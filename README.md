# JobWalkApp

Job walk app to help contractors collect all the right information during a job walk.

## Setup

1. Copy `.env.example` to `.env.local` and fill in AWS values.
2. DynamoDB attributes (already wired in code):
   - Index 1 (table): `pk1` / `sk1`
   - Index 2: `gsi1Pk2` / `gsi1Sk2`
   - Index 3: `gsi2Pk2` / `gsi2Sk2`
   - Index 4: `gsi3PK` / `gsi3SK`
   - Payload: `dataJSON` (stringified JSON)
   Set `DYNAMODB_INDEX2_NAME` and `DYNAMODB_INDEX3_NAME` to the **index names** shown in the AWS console (defaults assume `{pk}-{sk}-index`).
3. SES sender identity must be verified. SNS is used for SMS (US 10-digit numbers are stored as `+1…`).

## Person records

- Email login: `pk1` and `sk1` = `Data::Company::Resource::Person::ContractorCheckIn::${email}`
- Phone login: `gsi1Pk2` / `gsi1Sk2` = `phone::ContractorCheckIn::${mobile}` (`mobile` includes country code, e.g. `+15551234567`)

## Assign a project

Create an item on Index 3 (`gsi2Pk2`) for the contractor email:

- `pk1`: `Data::Company::Resource::Person::ContractorCheckIn::${email}`
- `sk1`: `Project::ContractorCheckIn::${projectId}`
- `gsi2Pk2`: `projects::ContractorCheckIn::${email}`
- `gsi2Sk2`: `Project::${projectId}`
- `dataJSON`: `{"projectId":"site-riverside","name":"Riverside Medical Plaza","address":"410 Harbor Ave"}`

Known placeholder `projectId` values: `site-riverside`, `site-oak`.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Phone app

The site can be installed from a phone browser after it is served over HTTPS (`next build` and `next start`, or the deployed site). Sign in once while online. The phone keeps that person in IndexedDB and can finish a job walk with no signal. The walk uploads the next time the same person is online and the session cookie is still valid. Sign-out removes the saved person, drafts, and cached surveys from the phone.

Android and iOS shells load that same hosted site. They do not bundle the API. Set `CAPACITOR_SERVER_URL` in the shell environment or in `.env.local`, then:

```bash
npm run cap:sync
npm run cap:android
```

`npm run cap:sync` updates the Android project. This PC can also generate the iOS project, but the Swift package link is a symlink and Windows blocks that unless Developer Mode is on. Building and running iOS needs a Mac with Xcode and an Apple Developer account: clone the repo, install dependencies, set `CAPACITOR_SERVER_URL`, run `npx cap sync ios` (this creates the symlink), and open the `ios` project in Xcode. The camera permission strings are already in the native projects so survey and nameplate photos keep using the existing camera button.

