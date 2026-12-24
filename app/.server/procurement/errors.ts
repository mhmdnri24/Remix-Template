export class PurchaseRequestError extends Error {
  constructor(
    message: string,
    readonly code = "INVALID",
  ) {
    super(message);
  }
}
