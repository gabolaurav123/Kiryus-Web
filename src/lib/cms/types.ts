export type CmsValues = Record<string, string>;
export type CmsAction = "save" | "publish" | "restore" | "discard";

export type CmsField = {
  key: string;
  label: string;
  maxLength: number;
  multiline: boolean;
};

export type CmsEntry = { version: number; action: CmsAction; by: string; at: string };

export type CmsPage = {
  id: string;
  path: string;
  label: string;
  fields: CmsField[];
  published: CmsValues;
  draft: CmsValues | null;
  version: number;
  history: CmsEntry[];
};

export type CmsDefinition = Pick<CmsPage, "id" | "path" | "label" | "fields"> & { defaults: CmsValues };

export type CmsSearchParams = Promise<Record<string, string | string[] | undefined>>;
