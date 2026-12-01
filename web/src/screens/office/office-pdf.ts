import { studioFetch, type ExtractResult, type FormDef, type ProductDetail } from '../../studio/api';
import { productInputBody, type ProductValues } from '../../studio/product-input';

function base64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(new Error('PDF를 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}

export async function createOfficePdf(file: File, form: FormDef) {
  const photos = import('./office-pdf-image').then(({ embeddedProductPhoto }) => embeddedProductPhoto([file])).catch(() => null);
  const result = await studioFetch<ExtractResult>('/extract', {
    method: 'POST', body: { files: [{ name: file.name.normalize('NFC'), data: await base64(file) }] },
  });
  if (result.warnings.length) throw new Error('PDF에 확인이 필요한 내용이 있어 제작을 멈췄어요.');
  const values: ProductValues = Object.fromEntries(Object.entries(result.values)
    .map(([key, value]) => [key, Array.isArray(value) ? value.join('\n') : value]));
  if (!values['제품명']?.trim() || !values['주요 특징']?.trim()) {
    throw new Error('PDF에서 제품명과 소개 내용을 함께 찾지 못했어요.');
  }
  values['콘텐츠 목적'] ||= '제품 소개';
  const image = await photos;
  const id = `pdf-${crypto.randomUUID().slice(0, 13)}`;
  return studioFetch<ProductDetail>('/products', {
    method: 'POST', body: { ...productInputBody(form, id, values, image ? [image] : []), office_preview: true },
  });
}
