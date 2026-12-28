'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FocalPointPicker } from '@/components/admin/FocalPointPicker';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { getFocalPoint, getObjectPosition } from '@/lib/media';
import { mediaDocToRef } from '@/lib/media-upload';
import type { HeroSlideConfig, MediaDoc } from '@/types/cms';

function makeSlideId(): string {
  return `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const DEFAULT_HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: 'default-mission',
    image: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FDSC_8445-2-scaled-79aa6abb.webp?alt=media&token=8c70b656-90e9-4964-b7ad-04fdf0ada39f',
      altVi: 'Người cao tuổi học tập và kết nối trong hoạt động cộng đồng của VIOBA',
      altEn: 'Older adults learning and connecting at a VIOBA community session',
      focalPoint: { x: 50, y: 22 },
    },
    eyebrowVi: 'Doanh nghiệp Xã hội VIOBA',
    eyebrowEn: 'Vietnam Organisation for Better Ageing',
    titleVi: 'Giải pháp sáng tạo cho xã hội già hóa',
    titleEn: 'Creative Solutions for an Ageing Society',
    descriptionVi:
      'Kiến tạo hệ sinh thái già hóa chủ động, nhân văn và bao trùm tại Việt Nam thông qua học tập suốt đời, nghiên cứu và đổi mới sáng tạo xã hội.',
    descriptionEn:
      'Building an active, dignified, and inclusive ecosystem for older adults across Vietnam through lifelong learning, research, and social innovation.',
    primaryCtaLabelVi: 'Tìm hiểu về VIOBA',
    primaryCtaLabelEn: 'Learn about VIOBA',
    primaryCtaHrefVi: '/ve-chung-toi',
    primaryCtaHrefEn: '/en/about',
    secondaryCtaLabelVi: 'Các giải pháp bền vững',
    secondaryCtaLabelEn: 'Sustainable solutions',
    secondaryCtaHrefVi: '/dich-vu',
    secondaryCtaHrefEn: '/en/services',
  },
  {
    id: 'default-consulting',
    image: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FDSC_1838-Enhanced-NR-scaled-b2b63063.webp?alt=media&token=4e1061db-955d-48e3-8bf0-6a7f7442d04e',
      altVi: 'Người cao tuổi tham gia hoạt động chia sẻ và phát triển cộng đồng tại Việt Nam',
      altEn: 'Older adults collaborating in a community program in Vietnam',
      focalPoint: { x: 50, y: 22 },
    },
    eyebrowVi: 'Nghiên cứu & Tư vấn',
    eyebrowEn: 'Consulting & Impact',
    titleVi: 'Nghiên cứu, Tư vấn & Giải pháp CSR/ESG',
    titleEn: 'Research, Advisory & CSR/ESG Solutions',
    descriptionVi:
      'Nghiên cứu thị trường, phân tích chính sách và thiết kế các chương trình CSR/ESG tạo tác động bền vững cho người cao tuổi và doanh nghiệp.',
    descriptionEn:
      'Evidence-based market research, policy advisory, and tailored CSR/ESG programs helping partners design age-friendly products and services.',
    primaryCtaLabelVi: 'Xem dịch vụ tư vấn',
    primaryCtaLabelEn: 'View services',
    primaryCtaHrefVi: '/dich-vu',
    primaryCtaHrefEn: '/en/services',
  },
  {
    id: 'default-community',
    image: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FDSC_4116-Enhanced-NR-scaled-fec07e44.webp?alt=media&token=75761589-399b-4abd-aa8a-536655387306',
      altVi: 'Hoạt động kết nối cộng đồng thân thiện với người cao tuổi cùng VIOBA',
      altEn: 'Intergenerational community gathering supported by VIOBA',
      focalPoint: { x: 45, y: 56 },
    },
    eyebrowVi: 'Cộng đồng & Hợp tác',
    eyebrowEn: 'Community & Partnerships',
    titleVi: 'Kiến tạo cộng đồng thân thiện với người cao tuổi',
    titleEn: 'Building Age-Friendly Communities Together',
    descriptionVi:
      'Đồng hành cùng các tổ chức, doanh nghiệp và địa phương thúc đẩy già hóa chủ động, nâng cao chất lượng sống cho người cao tuổi Việt Nam.',
    descriptionEn:
      'Partnering with organizations, businesses, and local communities to champion active ageing and lasting social impact across Vietnam.',
    primaryCtaLabelVi: 'Cùng hợp tác',
    primaryCtaLabelEn: 'Partner with us',
    primaryCtaHrefVi: '/lien-he',
    primaryCtaHrefEn: '/en/contact',
  },
  {
    id: 'default-lifelong-learning',
    image: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fhero%2Flifelong-learning-reading.webp?alt=media&token=0be4e197-b0a1-4258-b0e8-3815a04658b5',
      altVi: 'Người cao tuổi cùng gia đình đọc sách và học tập suốt đời',
      altEn: 'Older adult reading a book with family members in lifelong learning',
      focalPoint: { x: 50, y: 28 },
    },
    eyebrowVi: 'Học tập suốt đời',
    eyebrowEn: 'Lifelong Learning',
    titleVi: 'Học tập suốt đời cho tuổi vàng năng động',
    titleEn: 'Lifelong Learning for an Active Silver Age',
    descriptionVi:
      'Các khóa học thực tiễn, thân thiện về sức khỏe não bộ, an toàn số, ứng dụng AI và kỹ năng sống giúp người cao tuổi tự tin và gắn kết.',
    descriptionEn:
      'Practical, age-friendly courses in brain health, digital safety, AI literacy, and everyday life skills that keep older adults confident and connected.',
    primaryCtaLabelVi: 'Khám phá khóa học',
    primaryCtaLabelEn: 'Explore courses',
    primaryCtaHrefVi: '/khoa-hoc',
    primaryCtaHrefEn: '/en/courses',
  },
];

export function HeroSlideManager({
  slides,
  onChange,
}: {
  slides: HeroSlideConfig[];
  onChange: (next: HeroSlideConfig[]) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(slides[0]?.id || null);
  const [pickerSlideId, setPickerSlideId] = useState<string | null>(null);

  const updateSlide = (id: string, patch: Partial<HeroSlideConfig>) => {
    onChange(slides.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    const nextSlide: HeroSlideConfig = {
      id: makeSlideId(),
      image: { url: '', altVi: '', altEn: '', focalPoint: { x: 50, y: 25 } },
      titleVi: 'Tiêu đề slide mới',
      titleEn: 'New Slide Title',
      descriptionVi: '',
      descriptionEn: '',
      primaryCtaLabelVi: 'Tìm hiểu thêm',
      primaryCtaLabelEn: 'Learn more',
      primaryCtaHrefVi: '/ve-chung-toi',
      primaryCtaHrefEn: '/en/about',
    };
    onChange([...slides, nextSlide]);
    setExpandedId(nextSlide.id);
  };

  const loadDefaults = () => {
    onChange(DEFAULT_HERO_SLIDES.map((s) => ({ ...s, image: { ...s.image } })));
    setExpandedId(DEFAULT_HERO_SLIDES[0].id);
  };

  const hasMissingDefaultImages = slides.some((slide, idx) => {
    if (slide.image?.url) return false;
    return Boolean(
      DEFAULT_HERO_SLIDES.find((d) => d.id === slide.id)?.image.url ||
        DEFAULT_HERO_SLIDES[idx]?.image.url,
    );
  });

  const fillMissingDefaultImages = () => {
    onChange(
      slides.map((slide, idx) => {
        if (slide.image?.url) return slide;
        const match =
          DEFAULT_HERO_SLIDES.find((d) => d.id === slide.id) ||
          DEFAULT_HERO_SLIDES[idx];
        if (!match?.image.url) return slide;
        return {
          ...slide,
          image: {
            ...slide.image,
            url: match.image.url,
            focalPoint: match.image.focalPoint || slide.image?.focalPoint,
          },
        };
      }),
    );
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    onChange(next);
  };

  const removeSlide = (id: string) => {
    onChange(slides.filter((s) => s.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const handleSelectImage = (media: MediaDoc) => {
    if (!pickerSlideId) return;
    updateSlide(pickerSlideId, { image: mediaDocToRef(media) });
    setPickerSlideId(null);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#d8c8e2] bg-vioba-sand/35 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-base font-bold text-vioba-purple">
            Homepage Hero Slides
          </h3>
          <p className="text-xs text-vioba-muted">
            When at least one slide has an image URL, the homepage uses these slides instead of built-in defaults.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {slides.length === 0 ? (
            <button
              type="button"
              onClick={loadDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender/50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Default Slides
            </button>
          ) : null}
          {hasMissingDefaultImages ? (
            <button
              type="button"
              onClick={fillMissingDefaultImages}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender/50"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Fill Missing Default Images
            </button>
          ) : null}
          <button
            type="button"
            onClick={addSlide}
            className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-3 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slide
          </button>
        </div>
      </div>

      {slides.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d8c8e2] bg-white px-4 py-8 text-center text-xs text-vioba-muted">
          No custom hero slides configured yet. Click <strong>Load Default Slides</strong> to customize the current 4 slides, or add a new slide.
        </div>
      ) : (
        <div className="space-y-3">
          {slides.map((slide, idx) => {
            const isExpanded = expandedId === slide.id;
            return (
              <div
                key={slide.id}
                className="overflow-hidden rounded-xl border border-[#e3d5ea] bg-white shadow-2xs"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : slide.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {slide.image?.url ? (
                      <img
                        src={slide.image.url}
                        alt=""
                        style={{ objectPosition: getObjectPosition(slide.image) }}
                        className="h-10 w-16 shrink-0 rounded-lg border border-[#e3d5ea] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#d8c8e2] bg-[#faf8fc] text-vioba-muted/60">
                        <ImageIcon className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-vioba-ink">
                        Slide {idx + 1}: {slide.titleVi || slide.titleEn || 'Untitled'}
                      </p>
                      <p className="truncate text-xs text-vioba-muted">
                        {slide.image?.url ? slide.titleEn || 'No EN title' : 'Missing image URL'}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      aria-label="Move slide up"
                      className="rounded-lg border border-[#e3d5ea] p-1.5 text-vioba-muted hover:bg-vioba-lavender/50 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={() => moveSlide(idx, 1)}
                      aria-label="Move slide down"
                      className="rounded-lg border border-[#e3d5ea] p-1.5 text-vioba-muted hover:bg-vioba-lavender/50 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSlide(slide.id)}
                      aria-label="Remove slide"
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : slide.id)}
                      aria-label={isExpanded ? 'Collapse slide' : 'Expand slide'}
                      className="rounded-lg p-1.5 text-vioba-muted hover:bg-vioba-lavender/50"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="space-y-4 border-t border-[#f0e9f4] bg-[#faf8fc]/60 p-4">
                    {/* Image & Focal Point */}
                    <div className="space-y-3 rounded-xl border border-[#e3d5ea] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                          Slide Image
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerSlideId(slide.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-vioba-lavender/70 px-3 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          Choose / Upload Image
                        </button>
                      </div>

                      <input
                        type="url"
                        value={slide.image?.url || ''}
                        onChange={(e) =>
                          updateSlide(slide.id, {
                            image: { ...slide.image, url: e.target.value },
                          })
                        }
                        placeholder="https://..."
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />

                      {slide.image?.url ? (
                        <FocalPointPicker
                          imageUrl={slide.image.url}
                          value={getFocalPoint(slide.image)}
                          onChange={(fp) =>
                            updateSlide(slide.id, {
                              image: { ...slide.image, focalPoint: fp },
                            })
                          }
                          showAspectPreviews
                        />
                      ) : null}
                    </div>

                    {/* VI / EN Copy */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="space-y-2.5 rounded-xl border border-[#e3d5ea] bg-white p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-vioba-purple">
                          Vietnamese (VI)
                        </p>
                        <input
                          type="text"
                          value={slide.eyebrowVi || ''}
                          onChange={(e) =>
                            updateSlide(slide.id, { eyebrowVi: e.target.value })
                          }
                          placeholder="Eyebrow label"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                        />
                        <input
                          type="text"
                          value={slide.titleVi}
                          onChange={(e) =>
                            updateSlide(slide.id, { titleVi: e.target.value })
                          }
                          placeholder="Headline (VI)"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-sm font-semibold outline-none focus:border-vioba-purple"
                        />
                        <textarea
                          rows={2}
                          value={slide.descriptionVi}
                          onChange={(e) =>
                            updateSlide(slide.id, { descriptionVi: e.target.value })
                          }
                          placeholder="Description (VI)"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={slide.primaryCtaLabelVi}
                            onChange={(e) =>
                              updateSlide(slide.id, { primaryCtaLabelVi: e.target.value })
                            }
                            placeholder="Primary button label"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.primaryCtaHrefVi}
                            onChange={(e) =>
                              updateSlide(slide.id, { primaryCtaHrefVi: e.target.value })
                            }
                            placeholder="/ve-chung-toi"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.secondaryCtaLabelVi || ''}
                            onChange={(e) =>
                              updateSlide(slide.id, { secondaryCtaLabelVi: e.target.value })
                            }
                            placeholder="Secondary label (opt)"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.secondaryCtaHrefVi || ''}
                            onChange={(e) =>
                              updateSlide(slide.id, { secondaryCtaHrefVi: e.target.value })
                            }
                            placeholder="/dich-vu (opt)"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5 rounded-xl border border-[#e3d5ea] bg-white p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-sky-800">
                          English (EN)
                        </p>
                        <input
                          type="text"
                          value={slide.eyebrowEn || ''}
                          onChange={(e) =>
                            updateSlide(slide.id, { eyebrowEn: e.target.value })
                          }
                          placeholder="Eyebrow label"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                        />
                        <input
                          type="text"
                          value={slide.titleEn}
                          onChange={(e) =>
                            updateSlide(slide.id, { titleEn: e.target.value })
                          }
                          placeholder="Headline (EN)"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-sm font-semibold outline-none focus:border-vioba-purple"
                        />
                        <textarea
                          rows={2}
                          value={slide.descriptionEn}
                          onChange={(e) =>
                            updateSlide(slide.id, { descriptionEn: e.target.value })
                          }
                          placeholder="Description (EN)"
                          className="w-full rounded-lg border border-[#d8c8e2] px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={slide.primaryCtaLabelEn}
                            onChange={(e) =>
                              updateSlide(slide.id, { primaryCtaLabelEn: e.target.value })
                            }
                            placeholder="Primary button label"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.primaryCtaHrefEn}
                            onChange={(e) =>
                              updateSlide(slide.id, { primaryCtaHrefEn: e.target.value })
                            }
                            placeholder="/en/about"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.secondaryCtaLabelEn || ''}
                            onChange={(e) =>
                              updateSlide(slide.id, { secondaryCtaLabelEn: e.target.value })
                            }
                            placeholder="Secondary label (opt)"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                          <input
                            type="text"
                            value={slide.secondaryCtaHrefEn || ''}
                            onChange={(e) =>
                              updateSlide(slide.id, { secondaryCtaHrefEn: e.target.value })
                            }
                            placeholder="/en/services (opt)"
                            className="rounded-lg border border-[#d8c8e2] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerSlideId)}
        onClose={() => setPickerSlideId(null)}
        onSelect={handleSelectImage}
        accept="images"
        title="Select Hero Slide Image"
      />
    </div>
  );
}
