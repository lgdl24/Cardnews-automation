import { imageUrl, studioFetch, StudioError, type ExtractResult, type FormDef, type OfficePdfIdeas, type ProductDetail } from '../../studio/api';
import { productInputBody, type ProductImage, type ProductValues } from '../../studio/product-input';

export interface OfficePdfDraft {
  id: string;
  filename: string;
  values: ProductValues;
  image: ProductImage | null;
  /** PDF 앞쪽 페이지 그림(base64 JPG). AI 카드 무드 참고용 */
  pages?: string[];
  ideas?: OfficePdfIdeas;
  warnings: string[];
  saved?: boolean;
  corrected?: boolean;
}

const textValues = (values: Record<string, string | string[]>) => Object.fromEntries(Object.entries(values)
  .map(([key, value]) => [key, Array.isArray(value) ? value.join('\n') : value]));

export function base64(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}

export async function readOfficePdf(file: File): Promise<OfficePdfDraft> {
  const pdfImages = import('./office-pdf-image');
  const photos = pdfImages.then(({ embeddedProductPhoto }) => embeddedProductPhoto([file])).catch(() => null);
  const pages = pdfImages.then(({ pdfPagePictures }) => pdfPagePictures(file)).catch(() => []);
  const result = await studioFetch<ExtractResult>('/extract', {
    method: 'POST', body: { office_pdf: true, files: [{ name: file.name.normalize('NFC'), data: await base64(file) }] },
  });
  const values = textValues(result.values);
  values['콘텐츠 목적'] ||= '제품 소개';
  return { id: `pdf-${crypto.randomUUID().slice(0, 13)}`, filename: file.name, values, warnings: result.warnings,
    image: await photos, pages: await pages, ideas: result.office_ideas };
}

export function reviewSavedPdf(product: ProductDetail, corrected = false): OfficePdfDraft {
  const image = product.input.images.find(({ usage, kind }) => usage === '가능' && (!kind || kind === '제품'));
  return { id: corrected ? `pdf-${crypto.randomUUID().slice(0, 13)}` : product.id, filename: image?.source || product.name, values: textValues(product.input.values),
    image: image ? { ...image, kind: image.kind || '제품', preview: imageUrl(product.id, image.file) } : null,
    warnings: [], ideas: product.office_ideas, saved: !corrected, corrected };
}

export function hasOfficePdfFacts(draft: OfficePdfDraft) {
  return Boolean(draft.values['제품명']?.trim() && draft.values['주요 특징']?.trim());
}

export async function submitOfficePdf(draft: OfficePdfDraft, form: FormDef) {
  let image = draft.image;
  if (draft.corrected && image?.preview && !image.data) {
    const response = await fetch(image.preview);
    if (!response.ok) throw new Error('기존 사진을 읽을 수 없어요. 제품 사진을 다시 골라 주세요.');
    image = { ...image, data: await base64(await response.blob()) };
  }
  const body = { ...productInputBody(form, draft.id, draft.values, image ? [image] : []), ...(draft.pages?.length ? { reference_pages: draft.pages } : {}) };
  const path = `/products/${encodeURIComponent(draft.id)}`;
  if (draft.saved) return studioFetch<ProductDetail>(`${path}/office-resume`, { method: 'POST', body });
  try {
    return await studioFetch<ProductDetail>('/products', { method: 'POST', body: { ...body, office_preview: true } });
  } catch (error) {
    if (!(error instanceof StudioError) || error.status !== 409) throw error;
    const product = await studioFetch<ProductDetail>(path);
    if (!product.office_preview?.pdf) throw error;
    return product;
  }
}
