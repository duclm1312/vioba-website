import { getPageBySlug } from '@/lib/content';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { PageHero } from '@/components/public/PageHero';

export function PolicyView() {
  const page = getPageBySlug('chinh-sach-su-dung');

  return (
    <>
      <PageHero
        locale="vi"
        eyebrow="Chính sách"
        title={page?.vi.title || 'Chính sách sử dụng website VIOBA'}
        breadcrumbs={[{ label: 'Chính sách sử dụng' }]}
      />

      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <div className="rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs sm:p-10">
          <BlockRenderer html={page?.vi.html || ''} />
        </div>
      </section>
    </>
  );
}
