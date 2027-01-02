import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { awsClientConfig } from "./awsEnv";
import { logAwsError, logAwsResponse } from "./awsLog";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient(awsClientConfig());

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

export function tableName() {
  const name = process.env.DYNAMODB_TABLE;
  if (!name) throw new Error("DYNAMODB_TABLE is not set");
  return name;
}

// Attribute map (this table):
// Index 1 (table): pk1 / sk1
// Index 2:         gsi1Pk2 / gsi1Sk2
// Index 3:         gsi2Pk2 / gsi2Sk2
// Index 4:         gsi3PK / gsi3SK
export function index2Name() {
  return process.env.DYNAMODB_INDEX2_NAME || "gsi1Pk2-gsi1Sk2-index";
}

export function index3Name() {
  return process.env.DYNAMODB_INDEX3_NAME || "gsi2Pk2-gsi2Sk2-index";
}

export async function putItem(item) {
  try {
    const result = await docClient.send(
      new PutCommand({ TableName: tableName(), Item: item }),
    );
    logAwsResponse("DynamoDB PutItem", {
      table: tableName(),
      key: { pk1: item.pk1, sk1: item.sk1 },
      metadata: result.$metadata,
    });
  } catch (error) {
    logAwsError("DynamoDB PutItem", error);
    throw error;
  }
}


export async function updateItem(params) {
  try {
    const result = await docClient.send(
      new UpdateCommand({ TableName: tableName(), ...params }),
    );
    logAwsResponse("DynamoDB UpdateItem", {
      table: tableName(),
      key: params.Key,
      metadata: result.$metadata,
    });
    return result.Attributes || null;
  } catch (error) {
    logAwsError("DynamoDB UpdateItem", error);
    throw error;
  }
}

export async function getItem(key) {
  try {
    const result = await docClient.send(
      new GetCommand({ TableName: tableName(), Key: key }),
    );
    logAwsResponse("DynamoDB GetItem", {
      table: tableName(),
      key,
      item: result.Item ?? null,
      metadata: result.$metadata,
    });
    return result.Item || null;
  } catch (error) {
    logAwsError("DynamoDB GetItem", error);
    throw error;
  }
}

export async function deleteItem(key) {
  await docClient.send(
    new DeleteCommand({ TableName: tableName(), Key: key }),
  );
}

export async function queryGsi1(gsi1Pk2) {
  const result = await docClient.send(
    new QueryCommand({
      TableName: tableName(),
      IndexName: index2Name(),
      KeyConditionExpression: "gsi1Pk2 = :gsi1Pk2",
      ExpressionAttributeValues: { ":gsi1Pk2": gsi1Pk2 },
      Limit: 1,
    }),
  );
  return result.Items?.[0] || null;
}

export async function queryGsi1All(gsi1Pk2) {
  return queryAllPages("DynamoDB Query gsi1", {
    IndexName: index2Name(),
    KeyConditionExpression: "gsi1Pk2 = :gsi1Pk2",
    ExpressionAttributeValues: { ":gsi1Pk2": gsi1Pk2 },
  });
}


export async function queryGsi1Range(gsi1Pk2, fromSk, toSk) {
  return queryAllPages("DynamoDB Query gsi1 range", {
    IndexName: index2Name(),
    KeyConditionExpression: "gsi1Pk2 = :gsi1Pk2 AND gsi1Sk2 BETWEEN :from AND :to",
    ExpressionAttributeValues: {
      ":gsi1Pk2": gsi1Pk2,
      ":from": fromSk,
      ":to": toSk,
    },
  });
}

async function queryAllPages(label, params) {
  const items = [];
  let exclusiveStartKey;
  try {
    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: tableName(),
          ...params,
          ...(exclusiveStartKey ? { ExclusiveStartKey: exclusiveStartKey } : {}),
        }),
      );
      if (result.Items?.length) items.push(...result.Items);
      exclusiveStartKey = result.LastEvaluatedKey;
    } while (exclusiveStartKey);
    logAwsResponse(label, {
      table: tableName(),
      count: items.length,
    });
    return items;
  } catch (error) {
    logAwsError(label, error);
    throw error;
  }
}

export async function queryByPkAndSkPrefix(pk1, skPrefix) {
  return queryAllPages("DynamoDB Query", {
    KeyConditionExpression: "pk1 = :pk1 AND begins_with(sk1, :sk1)",
    ExpressionAttributeValues: { ":pk1": pk1, ":sk1": skPrefix },
  });
}

export async function queryGsi2(gsi2Pk2) {
  return queryAllPages("DynamoDB Query gsi2", {
    IndexName: index3Name(),
    KeyConditionExpression: "gsi2Pk2 = :gsi2Pk2",
    ExpressionAttributeValues: { ":gsi2Pk2": gsi2Pk2 },
  });
}

export async function queryGsi2Range(gsi2Pk2, fromSk, toSk) {
  return queryAllPages("DynamoDB Query gsi2 range", {
    IndexName: index3Name(),
    KeyConditionExpression: "gsi2Pk2 = :gsi2Pk2 AND gsi2Sk2 BETWEEN :from AND :to",
    ExpressionAttributeValues: {
      ":gsi2Pk2": gsi2Pk2,
      ":from": fromSk,
      ":to": toSk,
    },
  });
}

export async function queryGsi2Prefix(gsi2Pk2, skPrefix) {
  return queryAllPages("DynamoDB Query gsi2 prefix", {
    IndexName: index3Name(),
    KeyConditionExpression: "gsi2Pk2 = :gsi2Pk2 AND begins_with(gsi2Sk2, :gsi2Sk2)",
    ExpressionAttributeValues: { ":gsi2Pk2": gsi2Pk2, ":gsi2Sk2": skPrefix },
  });
}

export async function queryGsi1Prefix(gsi1Pk2, skPrefix) {
  return queryAllPages("DynamoDB Query gsi1 prefix", {
    IndexName: index2Name(),
    KeyConditionExpression: "gsi1Pk2 = :gsi1Pk2 AND begins_with(gsi1Sk2, :gsi1Sk2)",
    ExpressionAttributeValues: { ":gsi1Pk2": gsi1Pk2, ":gsi1Sk2": skPrefix },
  });
}
