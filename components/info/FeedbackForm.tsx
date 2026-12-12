'use client';

import { useId, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { FEEDBACK_URL } from '@/lib/feedback';
import { FEEDBACK_TOPICS } from '@/lib/faq';

/**
 * Feedback without a server: the form writes the message into the visitor's own email
 * app (a mailto: link to FEEDBACK_URL's address). Nothing is sent or stored by Quark
 * until they press Send there. If NEXT_PUBLIC_FEEDBACK_URL points to a web form
 * instead, the page links to that form.
 */
const MAILTO = FEEDBACK_URL.startsWith('mailto:');
const ADDRESS = MAILTO ? decodeURIComponent(FEEDBACK_URL.slice(7).split('?')[0]) : '';

export default function FeedbackForm() {
  const id = useId();
  const [topic, setTopic] = useState<string>(FEEDBACK_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [page, setPage] = useState('');
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');

  if (!MAILTO) {
    return (
      <div className="card p-6">
        <p className="text-sm text-slate-600">Our feedback form opens in a new tab.</p>
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4">
          Give feedback <Send className="h-4 w-4" aria-hidden />
        </a>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write a message first.');
      document.getElementById(`${id}-message`)?.focus();
      return;
    }
    setError('');
    const lines = [message.trim(), ''];
    if (page.trim()) lines.push(`Page or screen: ${page.trim()}`);
    lines.push('(Sent from the Quark FAQ page)');
    const body = lines.join('\n');
    const href = `mailto:${ADDRESS}?subject=${encodeURIComponent(`Quark feedback: ${topic}`)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setOpened(true);
  };

  return (
    <form onSubmit={submit} noValidate className="card space-y-5 p-6" aria-describedby={`${id}-how`}>
      <p id={`${id}-how`} className="text-sm text-slate-600">
        Pressing the button opens your email app with this message filled in. Nothing is sent until you press Send
        there, and Quark keeps nothing from this form. Please leave out photos of schoolwork and other private details.
      </p>

      <div>
        <label htmlFor={`${id}-topic`} className="block text-sm font-semibold text-slate-900">
          Topic
        </label>
        <select
          id={`${id}-topic`}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:max-w-xs"
        >
          {FEEDBACK_TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${id}-message`} className="block text-sm font-semibold text-slate-900">
          Your message <span className="font-normal text-slate-500">(required)</span>
        </label>
        <textarea
          id={`${id}-message`}
          required
          rows={6}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-page`} className="block text-sm font-semibold text-slate-900">
          Which page or screen? <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input
          id={`${id}-page`}
          type="text"
          maxLength={200}
          value={page}
          onChange={(e) => setPage(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:max-w-md"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" className="btn btn-primary">
          Write the email <Send className="h-4 w-4" aria-hidden />
        </button>
        <p className="text-sm text-slate-500">
          Or write to{' '}
          <a href={`mailto:${ADDRESS}`} className="btn-link">
            {ADDRESS}
          </a>
        </p>
      </div>

      {opened && (
        <p role="status" className="text-sm text-slate-700">
          Your email app should have opened. If it did not, copy your message and send it to {ADDRESS}.
        </p>
      )}
    </form>
  );
}
