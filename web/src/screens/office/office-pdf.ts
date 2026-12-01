import { studioFetch, type ExtractResult, type FormDef, type ProductDetail } from '../../studio/api';
import { productInputBody, type ProductImage, type ProductValues } from '../../studio/product-input';

export interface OfficePdfDraft {
  id: string;
  values: ProductValues;
  images: ProductImage[];
  missing: string[];
  warnings: string[];
}

export async function readOfficePdf(form: FormDef, values: ProductValues, files: File[], result: ExtractResult): Promise<OfficePdfDraft> {
  const image = await import('./office-pdf-image').then(({ embeddedProductPhoto }) => embeddedProductPhoto(files)).catch(() => null);
  const missing = form.groups.flatMap((group) => group.fields)
    .filter((field) => field.required && (field.type === 'images' ? !image : !values[field.key]?.trim() && field.default === undefined))
    .map((field) => field.key);
  return { id: `pdf-${crypto.randomUUID().slice(0, 13)}`, values, images: image ? [image] : [], missing, warnings: result.warnings };
}

export async function registerOfficePdf(form: FormDef, draft: OfficePdfDraft) {
  return studioFetch<ProductDetail>('/products', {
    method: 'POST', body: { ...productInputBody(form, draft.id, draft.values, draft.images), office_preview: true },
  });
}
