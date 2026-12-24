export function json(data, status = 200) {
  return Response.json(data, { status });
}

export function errorResponse(error) {
  const status = error.status || 500;
  const message =
    status === 500
      ? "Something went wrong. Try again."
      : error.message || "Request failed";
  return json({ error: message }, status);
}
