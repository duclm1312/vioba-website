'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Send } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { CourseDoc } from '@/types/cms';

export function ContactForm({
  locale,
  contactEmail,
}: {
  locale: Locale;
  contactEmail: string;
}) {
  const isEn = locale === 'en';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[VIOBA.org] ${topic} - ${name}`);
    const body = encodeURIComponent(
      `${isEn ? 'Name' : 'Họ tên'}: ${name}\nEmail: ${email}\n${isEn ? 'Phone' : 'Điện thoại'}: ${phone}\n\n${message}`
    );
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[#ebdfd2] bg-vioba-sand/60 p-6 sm:p-8"
    >
      <h2 className="font-heading text-2xl font-bold text-vioba-purple">
        {isEn ? 'Send us a message' : 'Gửi tin nhắn cho VIOBA'}
      </h2>
      <p className="text-sm text-vioba-muted">
        {isEn
          ? 'Have a question about partnerships, consulting, or courses? Reach out below.'
          : 'Bạn quan tâm đến hợp tác, tư vấn hoặc khóa học? Hãy để lại lời nhắn bên dưới.'}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            {isEn ? 'Full name *' : 'Họ và tên *'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            {isEn ? 'Phone number' : 'Số điện thoại'}
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            {isEn ? 'Topic' : 'Chủ đề quan tâm'}
          </label>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          >
            <option value="general">{isEn ? 'General inquiry' : 'Thông tin chung'}</option>
            <option value="consulting">{isEn ? 'Consulting & Research' : 'Nghiên cứu & Tư vấn'}</option>
            <option value="partnership">{isEn ? 'CSR / ESG Partnership' : 'Hợp tác CSR & ESG'}</option>
            <option value="courses">{isEn ? 'Lifelong Learning Courses' : 'Khóa học Người cao tuổi'}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
          {isEn ? 'Message *' : 'Nội dung *'}
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-xl border border-[#dfd0bf] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-6 py-3 text-base font-bold text-white transition hover:bg-vioba-coral-dark"
      >
        <Send className="h-4 w-4" />
        {isEn ? 'Send inquiry' : 'Gửi liên hệ'}
      </button>

      {submitted ? (
        <p className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-vioba-purple">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-vioba-leaf" />
          {isEn
            ? `Your email draft is ready for ${contactEmail}. You can also call +84 39 913 1292 directly.`
            : `Ứng dụng email đã được mở tới ${contactEmail}. Bạn cũng có thể gọi trực tiếp +84 39 913 1292.`}
        </p>
      ) : null}
    </form>
  );
}

export function CourseRegistrationForm({
  courses,
  locale,
  contactEmail,
  defaultCourseSlug,
}: {
  courses: CourseDoc[];
  locale: Locale;
  contactEmail: string;
  defaultCourseSlug?: string;
}) {
  const isEn = locale === 'en';
  const [selectedSlug, setSelectedSlug] = useState(
    defaultCourseSlug || courses[0]?.slug || ''
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const selectedCourse = courses.find((c) => c.slug === selectedSlug);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const courseTitle =
      (isEn && selectedCourse?.en.enabled
        ? selectedCourse.en.title
        : selectedCourse?.vi.title) || selectedSlug;
    const subject = encodeURIComponent(
      `[${isEn ? 'Course Registration' : 'Đăng ký khóa học'}] ${courseTitle} - ${fullName}`
    );
    const body = encodeURIComponent(
      `${isEn ? 'Course' : 'Khóa học'}: ${courseTitle}\n${isEn ? 'Full name' : 'Họ tên'}: ${fullName}\n${isEn ? 'Phone' : 'Số điện thoại'}: ${phone}\nEmail: ${email}\n${isEn ? 'Note' : 'Ghi chú'}: ${note}`
    );
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div
      id="dang-ky-khoa-hoc"
      className="rounded-2xl border border-[#e3d5ea] bg-vioba-lavender/50 p-6 sm:p-8"
    >
      <h2 className="font-heading text-2xl font-bold text-vioba-purple">
        {isEn ? 'Course Registration' : 'Đăng ký khóa học'}
      </h2>
      <p className="mt-1.5 text-sm text-vioba-ink/80">
        {isEn
          ? 'Select a course to open its direct registration form or send your interest to VIOBA.'
          : 'Chọn khóa học bạn quan tâm để mở biểu mẫu đăng ký hoặc gửi thông tin tới VIOBA.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            {isEn ? 'Select course *' : 'Chọn khóa học *'}
          </label>
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full rounded-xl border border-[#d7c6e0] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          >
            {courses.map((course) => (
              <option key={course.slug} value={course.slug}>
                {isEn && course.en.enabled ? course.en.title : course.vi.title}
              </option>
            ))}
          </select>
        </div>

        {selectedCourse?.registrationUrl ? (
          <div className="rounded-xl border border-vioba-purple/25 bg-white p-4">
            <p className="text-sm font-semibold text-vioba-ink">
              {isEn
                ? 'This course has an official Google registration form:'
                : 'Khóa học này có biểu mẫu đăng ký trực tuyến chính thức:'}
            </p>
            <a
              href={selectedCourse.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
            >
              {isEn ? 'Open Registration Form' : 'Mở biểu mẫu đăng ký ngay'}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
              {isEn ? 'Full name *' : 'Họ và tên *'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#d7c6e0] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
              {isEn ? 'Phone *' : 'Số điện thoại *'}
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#d7c6e0] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#d7c6e0] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-vioba-ink">
            {isEn ? 'Notes (optional)' : 'Ghi chú (không bắt buộc)'}
          </label>
          <textarea
            rows={2}
            maxLength={250}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-[#d7c6e0] bg-white px-3.5 py-2.5 text-base outline-none focus:border-vioba-purple"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-6 py-3 text-base font-bold text-white transition hover:bg-vioba-coral-dark"
        >
          <Send className="h-4 w-4" />
          {isEn ? 'Submit registration inquiry' : 'Gửi đăng ký tư vấn'}
        </button>

        {submitted ? (
          <p className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-vioba-purple">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-vioba-leaf" />
            {isEn
              ? `Registration email prepared for ${contactEmail}.`
              : `Thông tin đăng ký đã sẵn sàng gửi tới ${contactEmail}.`}
          </p>
        ) : null}
      </form>
    </div>
  );
}
