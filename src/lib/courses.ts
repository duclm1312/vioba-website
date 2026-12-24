import type { Locale } from '@/lib/i18n';
import type { CourseDoc } from '@/types/cms';

/**
 * Global switch for public course enrollment forms and registration buttons.
 * Set to `true` when VIOBA opens active enrollment for upcoming courses.
 */
export const COURSE_REGISTRATION_OPEN = false;

export type CourseLifecycle = 'active' | 'completed' | 'curriculum';

/**
 * Determines how a course should be presented across listing cards and detail pages.
 */
export function getCourseLifecycle(course: CourseDoc): CourseLifecycle {
  if (course.isComingSoon || !course.startDate) {
    return 'curriculum';
  }
  if (!COURSE_REGISTRATION_OPEN || !course.registrationEnabled) {
    return 'completed';
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  return course.startDate > todayIso ? 'active' : 'completed';
}

/**
 * Returns true only when an instructor name is meaningful to display
 * (omits redundant empty or "Vioba" / "VIOBA" values).
 */
export function shouldShowInstructor(instructor?: string): boolean {
  const normalized = (instructor || '').trim().toLowerCase();
  return normalized.length > 0 && normalized !== 'vioba';
}

/**
 * Ensures standalone mixed-case "Vioba" brand mentions render as all-caps "VIOBA"
 * without altering lowercase URLs (e.g. `vioba.org`) or handles (e.g. `ViobaSocialEnterprise`).
 */
export function normalizeViobaBrand(text: string): string {
  if (!text) return '';
  return text.replace(/\bVioba\b/g, 'VIOBA');
}

const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an ISO date string (YYYY-MM-DD) as `MM/YYYY` (VI) or `MMM YYYY` (EN).
 */
export function formatCourseMonthYear(isoDate: string | undefined, locale: Locale): string {
  if (!isoDate) return '';
  const match = isoDate.match(/^(\d{4})-(\d{2})/);
  if (!match) return isoDate;
  const year = match[1];
  const monthNum = Number.parseInt(match[2], 10);
  if (!Number.isFinite(monthNum) || monthNum < 1 || monthNum > 12) return year;

  if (locale === 'en') {
    return `${EN_MONTHS[monthNum - 1]} ${year}`;
  }
  return `${match[2]}/${year}`;
}

/**
 * Decodes common HTML entities in migrated course titles (such as `&amp;`)
 * and normalizes standalone "Vioba" mentions to "VIOBA".
 */
export function decodeCourseTitle(title: string): string {
  const decoded = (title || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
  return normalizeViobaBrand(decoded);
}

/**
 * Built-in bilingual on-demand training curriculum topics showcasing VIOBA's
 * core capacity-building capabilities. Any Firestore document with the same
 * `slug` overrides its entry automatically via `getPublishedCourses()`.
 */
export const ON_DEMAND_CURRICULUM_COURSES: CourseDoc[] = [
  {
    id: 'tap-huan-ho-tro-ky-thuat-thanh-lap-clb-lien-the-he-tu-giup-nhau',
    slug: 'tap-huan-ho-tro-ky-thuat-thanh-lap-clb-lien-the-he-tu-giup-nhau',
    enSlug: 'ishc-establishment-training-technical-support',
    status: 'published',
    featuredImage: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FQB-Y2-THUAN-HOA-ISHC-CMB-MEMBERS-a1633449.webp?alt=media&token=0919b568-86e9-4e38-8f42-d4f7623cd54b',
      altVi: 'Ban Chủ nhiệm Câu lạc bộ Liên thế hệ Tự giúp nhau trong hoạt động cộng đồng',
      altEn: 'Management board members of an Intergenerational Self-Help Club',
    },
    isComingSoon: true,
    format: 'hybrid',
    duration: 'Thiết kế linh hoạt (2–5 ngày + cố vấn thực địa)',
    registrationEnabled: false,
    publishedAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
    vi: {
      enabled: true,
      title: 'Tập huấn & Hỗ trợ kỹ thuật thành lập Câu lạc bộ Liên thế hệ Tự giúp nhau',
      excerpt:
        'Chương trình chuyển giao mô hình, quy trình vận hành 8 mảng hoạt động và cố vấn kỹ thuật giúp địa phương, tổ chức thành lập và duy trì bền vững CLB Liên thế hệ Tự giúp nhau.',
      blocks: [],
      html: `<p>Câu lạc bộ Liên thế hệ Tự giúp nhau (CLB LTHTGN) là mô hình cộng đồng toàn diện, nhân văn đã được nhân rộng thành công trên khắp Việt Nam và được ghi nhận trên thế giới. Kế thừa kinh nghiệm thực tiễn từ HelpAge International, VIOBA cung cấp gói tập huấn và hỗ trợ kỹ thuật trọn gói giúp các địa phương, Hội Người cao tuổi, tổ chức xã hội và doanh nghiệp thiết lập và vận hành hiệu quả mô hình này.</p>
<p>Chương trình kết hợp linh hoạt giữa đào tạo lý thuyết, thực hành tình huống thực tế và cố vấn đồng hành sau thành lập để bảo đảm CLB tự chủ tài chính, duy trì sinh hoạt chất lượng và tạo tác động đo lường được cho người cao tuổi cùng gia đình.</p>`,
    },
    en: {
      enabled: true,
      title: 'Training & Technical Support for Intergenerational Self-Help Clubs (ISHCs)',
      excerpt:
        'End-to-end model transfer, operational guidance across all 8 ISHC activity pillars, and field mentoring to help local partners establish and sustain effective clubs.',
      blocks: [],
      html: `<p>The Intergenerational Self-Help Club (ISHC) is a proven, holistic community model scaled across Vietnam and recognized internationally. Building on HelpAge International's legacy, VIOBA delivers practical training and technical assistance to help local authorities, Older People's Associations, NGOs, and corporate CSR/ESG partners launch and sustain thriving clubs.</p>
<p>Sessions blend core theory, participatory simulations, and post-launch mentoring so each club builds strong governance, financial sustainability, and measurable wellbeing outcomes for older adults and their families.</p>`,
    },
    syllabusHtml: `<ul>
<li>Tổng quan mô hình CLB Liên thế hệ Tự giúp nhau và 8 mảng hoạt động cốt lõi (tăng thu nhập, chăm sóc sức khỏe, chăm sóc tại nhà, tự giúp nhau, bảo vệ quyền lợi, học tập suốt đời, văn hóa – văn nghệ và huy động nguồn lực).</li>
<li>Quy trình vận động, khảo sát nhu cầu cộng đồng và các bước thành lập CLB đúng quy định.</li>
<li>Nâng cao năng lực cho Ban Chủ nhiệm CLB: lập kế hoạch năm, điều hành sinh hoạt định kỳ và quản lý thành viên liên thế hệ.</li>
<li>Thiết lập, quản trị Quỹ tăng thu nhập xoay vòng minh bạch và bền vững.</li>
<li>Tổ chức đội tình nguyện viên chăm sóc tại nhà và kết nối hệ thống y tế – an sinh địa phương.</li>
<li>Giám sát, đánh giá kết quả, ghi nhận câu chuyện tác động và chiến lược duy trì lâu dài.</li>
</ul>`,
    requirementsHtml: `<ul>
<li>Phù hợp với cán bộ Hội Người cao tuổi, chính quyền/đoàn thể địa phương, tổ chức phi chính phủ (NGO), doanh nghiệp triển khai CSR/ESG và các nhóm sáng kiến cộng đồng.</li>
<li>Thời lượng và mức độ hỗ trợ thực địa (khảo sát, lễ ra mắt, cố vấn định kỳ) được thiết kế linh hoạt theo mục tiêu của đơn vị.</li>
<li>Hỗ trợ trọn gói bộ tài liệu hướng dẫn, biểu mẫu quản trị và khung theo dõi – đánh giá.</li>
</ul>`,
  },
  {
    id: 'ky-nang-cham-soc-nguoi-cao-tuoi-tai-cong-dong',
    slug: 'ky-nang-cham-soc-nguoi-cao-tuoi-tai-cong-dong',
    enSlug: 'community-older-adult-care-skills',
    status: 'published',
    featuredImage: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FHB-HOMECARE-Y1-THIEU-NAU-ISHC-CAO-PHONG-MS-DUOI-3-7e9374d3.webp?alt=media&token=c02b95f3-7a10-48fa-b3e4-2dbb48271ab7',
      altVi: 'Tình nguyện viên chăm sóc người cao tuổi tại cộng đồng',
      altEn: 'Community volunteer providing warm care to an older woman',
    },
    isComingSoon: true,
    format: 'offline',
    duration: 'Thiết kế linh hoạt (2–3 ngày thực hành)',
    registrationEnabled: false,
    publishedAt: '2026-11-25T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
    vi: {
      enabled: true,
      title: 'Kỹ năng chăm sóc người cao tuổi tại cộng đồng',
      excerpt:
        'Trang bị kiến thức thực tiễn và kỹ năng thực hành chăm sóc lấy người cao tuổi làm trung tâm cho tình nguyện viên, người nhà và đội ngũ chăm sóc cơ sở.',
      blocks: [],
      html: `<p>Chăm sóc người cao tuổi không chỉ dừng lại ở hỗ trợ sinh hoạt hàng ngày mà còn đòi hỏi sự thấu hiểu tâm lý, an toàn thể chất và tôn trọng phẩm giá của mỗi cá nhân. Chuyên đề được VIOBA thiết kế theo hướng trực quan, dễ nhớ, dễ áp dụng ngay trong bối cảnh gia đình và cộng đồng Việt Nam.</p>
<p>Học viên được thực hành trực tiếp trên các tình huống chăm sóc phổ biến, từ theo dõi sức khỏe cơ bản, phòng ngừa té ngã đến giao tiếp tích cực với người suy giảm trí nhớ hoặc sa sút trí tuệ, đồng thời biết cách chăm sóc chính bản thân người chăm sóc để phòng tránh kiệt sức.</p>`,
    },
    en: {
      enabled: true,
      title: 'Community-Based Older Adult Care Skills',
      excerpt:
        'Practical, hands-on training in person-centered care, safety, and psychosocial support for volunteers, family caregivers, and grassroots care teams.',
      blocks: [],
      html: `<p>Quality care for older adults goes beyond daily assistance—it requires empathy, physical safety, and respect for individual dignity. VIOBA designs this course around clear, practical methods tailored directly to Vietnamese households and community settings.</p>
<p>Participants practice real-life scenarios covering basic health monitoring, fall prevention, positive communication with people living with dementia, and caregiver self-care strategies to prevent burnout.</p>`,
    },
    syllabusHtml: `<ul>
<li>Nguyên tắc chăm sóc lấy người cao tuổi làm trung tâm: tôn trọng phẩm giá, quyền tự chủ và cá nhân hóa hỗ trợ.</li>
<li>Hỗ trợ sinh hoạt hàng ngày an toàn (vận động, dinh dưỡng, vệ sinh cá nhân) và phòng ngừa té ngã tại nhà.</li>
<li>Theo dõi các dấu hiệu sức khỏe cơ bản, quản lý bệnh mạn tính thường gặp và nhận diện dấu hiệu cần chuyển tuyến y tế.</li>
<li>Kỹ năng giao tiếp thấu cảm, hỗ trợ tâm lý xã hội và chăm sóc người có dấu hiệu suy giảm trí nhớ/sa sút trí tuệ.</li>
<li>Phối hợp đội tình nguyện viên chăm sóc tại nhà, ghi chép hồ sơ đơn giản và kết nối nguồn lực địa phương.</li>
<li>Kỹ năng tự chăm sóc, quản lý căng thẳng và phòng ngừa kiệt sức dành cho người chăm sóc.</li>
</ul>`,
    requirementsHtml: `<ul>
<li>Phù hợp với tình nguyện viên cộng đồng, đội chăm sóc tại nhà của CLB LTHTGN, người chăm sóc gia đình, nhân viên công tác xã hội và cán bộ y tế cơ sở.</li>
<li>Không yêu cầu bằng cấp chuyên môn y khoa trước đó; ưu tiên hình thức học trực tiếp kết hợp thực hành nhóm.</li>
</ul>`,
  },
  {
    id: 'gia-hoa-chu-dong-va-chuan-bi-cho-tuoi-gia',
    slug: 'gia-hoa-chu-dong-va-chuan-bi-cho-tuoi-gia',
    enSlug: 'active-ageing-and-later-life-preparation',
    status: 'published',
    featuredImage: {
      url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fmigrated%2FDSC_8473-4604fb4b.webp?alt=media&token=3d72381c-ba9f-4db2-b234-e2696bc9d718',
      altVi: 'Người cao tuổi năng động và chuẩn bị chủ động cho tuổi già',
      altEn: 'Active older adults engaging in lifelong learning and social life',
    },
    isComingSoon: true,
    format: 'hybrid',
    duration: 'Thiết kế linh hoạt (1–2 ngày / chuỗi hội thảo)',
    registrationEnabled: false,
    publishedAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
    vi: {
      enabled: true,
      title: 'Già hóa chủ động & Chuẩn bị toàn diện cho tuổi già',
      excerpt:
        'Giúp người tham gia hiểu đúng về già hóa dân số, gỡ bỏ định kiến tuổi tác và xây dựng lộ trình chủ động về sức khỏe, tài chính, kết nối xã hội và môi trường sống.',
      blocks: [],
      html: `<p>Già hóa là hành trình diễn ra suốt cuộc đời chứ không chỉ bắt đầu ở tuổi nghỉ hưu. Việc hiểu đúng quy luật lão hóa và chuẩn bị sớm giúp mỗi người giữ vững sức khỏe thể chất, tinh thần, tính tự chủ tài chính và niềm vui cống hiến trong những năm tháng trưởng thành.</p>
<p>Chuyên đề do VIOBA biên soạn phù hợp với cả chuỗi hội thảo nội bộ dành cho cán bộ, nhân viên doanh nghiệp trước tuổi nghỉ hưu lẫn các chương trình truyền thông – nâng cao nhận thức tại cộng đồng.</p>`,
    },
    en: {
      enabled: true,
      title: 'Active Ageing & Proactive Preparation for Later Life',
      excerpt:
        'Demystifying ageing, challenging ageism, and guiding participants to build a holistic roadmap covering health, finances, purpose, and age-friendly living.',
      blocks: [],
      html: `<p>Ageing is a lifelong journey, not a stage that begins abruptly at retirement. Preparing early empowers individuals to protect their physical and cognitive health, maintain financial resilience, and sustain social connection and purpose.</p>
<p>This module adapts seamlessly for pre-retirement corporate employee programs as well as community awareness workshops and intergenerational dialogues.</p>`,
    },
    syllabusHtml: `<ul>
<li>Bức tranh già hóa dân số tại Việt Nam và gỡ bỏ những định kiến phổ biến về tuổi tác (chống phân biệt tuổi tác).</li>
<li>Trụ cột 1 – Sức khỏe thể chất & não bộ: dinh dưỡng, vận động, giấc ngủ và thói quen dự phòng bệnh mạn tính.</li>
<li>Trụ cột 2 – Chủ động tài chính & an toàn số: lập kế hoạch chi tiêu, bảo vệ tài sản và phòng tránh rủi ro lừa đảo.</li>
<li>Trụ cột 3 – Kết nối xã hội & mục đích sống: học tập suốt đời, hoạt động tình nguyện, làm việc linh hoạt và gắn kết liên thế hệ.</li>
<li>Trụ cột 4 – Môi trường sống an toàn, thân thiện với tuổi tác.</li>
<li>Thực hành xây dựng kế hoạch hành động cá nhân cho giai đoạn tuổi vàng khỏe mạnh và chủ động.</li>
</ul>`,
    requirementsHtml: `<ul>
<li>Phù hợp với người lao động giai đoạn tiền hưu trí, chương trình phúc lợi/ESG của doanh nghiệp, tổ chức xã hội và cộng đồng người cao tuổi.</li>
<li>Có thể tổ chức dưới dạng hội thảo chuyên đề ngắn (2–3 giờ), tập huấn 1–2 ngày hoặc chuỗi buổi học định kỳ.</li>
</ul>`,
  },
];

export const CURRICULUM_PRIORITY_SLUGS = ON_DEMAND_CURRICULUM_COURSES.map((c) => c.slug);
