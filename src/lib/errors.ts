/** An error whose message is safe to show to the user. */
export class AppError extends Error {}
export const forbidden = () => new AppError("You do not have permission to do that.");
export const notFoundError = () => new AppError("Record not found.");
