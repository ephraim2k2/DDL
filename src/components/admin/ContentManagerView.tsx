"use client";

import { useState, type FormEvent } from "react";
import type { AdminFaq, NewsItem } from "./adminMockData";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Save,
} from "lucide-react";

export interface ContactInquiryItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  status: "Unread" | "Replied";
  createdAt: string;
}

interface ContentManagerViewProps {
  news: NewsItem[];
  onAddNews: (item: NewsItem) => void;
  prayerText: string;
  onSavePrayer: (text: string) => void;
  faqs: AdminFaq[];
  onSaveFaqs: (faqs: AdminFaq[]) => void;
  inquiries: ContactInquiryItem[];
  onToggleInquiryStatus: (id: string, nextStatus: "Unread" | "Replied") => void;
}

export function ContentManagerView({
  news,
  onAddNews,
  prayerText,
  onSavePrayer,
  faqs,
  onSaveFaqs,
  inquiries,
  onToggleInquiryStatus,
}: ContentManagerViewProps) {
  const [subTab, setSubTab] = useState<
    "news" | "prayers" | "faqs" | "inquiries"
  >("news");
  const unreadInquiriesCount = inquiries.filter(
    (i) => i.status === "Unread"
  ).length;
  const [newsTitle, setNewsTitle] = useState("");
  const [newsSummary, setNewsSummary] = useState("");
  const [prayerDraft, setPrayerDraft] = useState(prayerText);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  const handleCreateNews = (e: FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsSummary.trim()) return;
    onAddNews({
      id: `news-${Date.now()}`,
      date: "18 Nov 2026",
      title: newsTitle.trim(),
      summary: newsSummary.trim(),
      status: "Published",
    });
    setNewsTitle("");
    setNewsSummary("");
  };

  const handleAddFaq = (e: FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;
    onSaveFaqs([
      ...faqs,
      {
        id: `faq-${Date.now()}`,
        question: faqQuestion.trim(),
        answer: faqAnswer.trim(),
      },
    ]);
    setFaqQuestion("");
    setFaqAnswer("");
  };

  const moveFaq = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= faqs.length) return;
    const copy = [...faqs];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onSaveFaqs(copy);
  };

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div
        role="tablist"
        aria-label="Content Sections"
        className="flex gap-2 border-b border-[#DCE3EC] pb-3"
      >
        {[
          { id: "news", label: "Latest Project News & Events" },
          { id: "prayers", label: "Prayers & Reflections" },
          { id: "faqs", label: "Donor FAQs" },
          {
            id: "inquiries",
            label:
              unreadInquiriesCount > 0
                ? `Contact Inquiries (${unreadInquiriesCount} New)`
                : `Contact Inquiries (${inquiries.length})`,
          },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                setSubTab(
                  tab.id as "news" | "prayers" | "faqs" | "inquiries"
                )
              }
              className={`rounded-md border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                active
                  ? "border-[#2DB5E8] bg-[#2DB5E8] text-white"
                  : "border-[#DCE3EC] bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: News & Events */}
      {subTab === "news" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateNews}
            className="lg:col-span-5 rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4 h-fit"
          >
            <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
              Publish Project Update
            </h3>
            <div className="space-y-1">
              <label
                htmlFor="news-title"
                className="block text-xs font-semibold text-[#475569]"
              >
                Headline
              </label>
              <input
                id="news-title"
                type="text"
                required
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="e.g. Retirement Home Phase II Plastering"
                className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="news-summary"
                className="block text-xs font-semibold text-[#475569]"
              >
                Summary
              </label>
              <textarea
                id="news-summary"
                rows={4}
                required
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="Write a concise field update..."
                className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2DB5E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Publish Update</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] divide-y divide-[#DCE3EC]">
            {news.map((item) => (
              <div key={item.id} className="p-5 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#475569]">
                    {item.date}
                  </span>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                    {item.status}
                  </span>
                </div>
                <h4 className="font-serif text-lg font-semibold text-[#0F172A]">
                  {item.title}
                </h4>
                <p className="text-sm text-[#475569]">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 2: Prayers & Reflections */}
      {subTab === "prayers" && (
        <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4 max-w-3xl">
          <h3 className="font-serif text-xl font-semibold text-[#0F172A]">
            Congregational Prayer &amp; Spiritual Resources Editor
          </h3>
          <textarea
            aria-label="Congregational Prayer Text"
            rows={6}
            value={prayerDraft}
            onChange={(e) => setPrayerDraft(e.target.value)}
            className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] p-4 font-serif text-base leading-relaxed text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onSavePrayer(prayerDraft)}
            className="inline-flex items-center gap-2 rounded-md bg-[#2DB5E8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Publish Prayer</span>
          </button>
        </div>
      )}

      {/* Sub-tab 3: Donor FAQs */}
      {subTab === "faqs" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddFaq}
            className="lg:col-span-5 rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4 h-fit"
          >
            <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
              Add Donor FAQ
            </h3>
            <div className="space-y-1">
              <label
                htmlFor="faq-q"
                className="block text-xs font-semibold text-[#475569]"
              >
                Question
              </label>
              <input
                id="faq-q"
                type="text"
                required
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
                className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="faq-a"
                className="block text-xs font-semibold text-[#475569]"
              >
                Answer
              </label>
              <textarea
                id="faq-a"
                rows={4}
                required
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
                className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2DB5E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add FAQ</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] divide-y divide-[#DCE3EC]">
            {faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="p-5 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <h4 className="font-semibold text-[#0F172A]">
                    {faq.question}
                  </h4>
                  <p className="text-sm text-[#475569]">{faq.answer}</p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveFaq(idx, -1)}
                    aria-label="Move FAQ up"
                    className="rounded border border-[#DCE3EC] p-1 text-[#475569] hover:text-[#0F172A]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFaq(idx, 1)}
                    aria-label="Move FAQ down"
                    className="rounded border border-[#DCE3EC] p-1 text-[#475569] hover:text-[#0F172A]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Contact Page Inquiries */}
      {subTab === "inquiries" && (
        <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] divide-y divide-[#DCE3EC]">
          {inquiries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <MessageSquare
                className="mx-auto h-6 w-6 text-[#475569]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0F172A]">
                No contact inquiries yet
              </p>
              <p className="text-xs text-[#475569]">
                Messages submitted through the Contact Us form on the public
                portal will appear here automatically.
              </p>
            </div>
          ) : (
            inquiries.map((inq) => {
              const isUnread = inq.status === "Unread";
              return (
                <div
                  key={inq.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          isUnread
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="rounded-md border border-[#DCE3EC] bg-[#F4F7FA] px-2 py-0.5 text-[11px] font-medium text-[#2DB5E8]">
                        {inq.topic}
                      </span>
                      <span className="text-xs text-[#475569]">
                        {inq.createdAt}
                      </span>
                    </div>

                    <h4 className="font-semibold text-[#0F172A]">{inq.name}</h4>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
                      <a
                        href={`mailto:${inq.email}`}
                        className="inline-flex items-center gap-1.5 text-[#2DB5E8] hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{inq.email}</span>
                      </a>
                      {inq.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{inq.phone}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed text-[#0F172A] pt-1 whitespace-pre-line">
                      {inq.message}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(
                        `Re: ${inq.topic} — DDL Development Office`
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reply</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleInquiryStatus(
                          inq.id,
                          isUnread ? "Replied" : "Unread"
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isUnread
                          ? "bg-[#2DB5E8] text-white hover:bg-[#1B9ED0]"
                          : "border border-[#DCE3EC] bg-[#F4F7FA] text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isUnread ? "Mark Replied" : "Mark Unread"}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
