import { handle, ok } from "@/lib/http";
import { tagModel } from "@/models/tag.model";

export const tagController = {
  list: () => handle(async () => ok(await tagModel.list())),
};
