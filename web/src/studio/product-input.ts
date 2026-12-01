import type { FormDef } from './api';

export type ProductValues = Record<string, string>;
export interface ProductImage {
  file: string;
  desc: string;
  source: string;
  usage: string;
  kind: string;
  data?: string;
  preview?: string;
}

export function productInputBody(form: FormDef, id: string, values: ProductValues, images: ProductImage[]) {
  return {
    id,
    values: Object.fromEntries(form.groups.flatMap((group) => group.fields)
      .filter((field) => field.type !== 'images')
      .map((field) => {
        const value = values[field.key] ?? (field.default === undefined ? '' : String(field.default));
        return [field.key, field.type === 'list' ? value.split('\n').map((line) => line.replace(/^[-*]\s*/, '').trim()).filter(Boolean) : value];
      })),
    images: images.map(({ file, desc, source, usage, kind, data }) => ({ file, desc, source, usage, kind, data })),
  };
}
