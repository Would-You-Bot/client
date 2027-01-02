import { ObjectId } from "mongodb";
import type { MongoDocument } from "../types/mongo-document.ts";
import { dateOrNull } from "./values.ts";

export const createdAt = (document: MongoDocument): Date =>
  dateOrNull(document.createdAt) ??
  dateOrNull(document.created) ??
  (document._id instanceof ObjectId ? document._id.getTimestamp() : new Date(0));
