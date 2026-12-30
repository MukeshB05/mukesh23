import { type FormEvent, useState } from 'react';
import {
  CONTACT_EMAIL,
  CONTACT_LOCATION,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_RAW,
  FORMSUBMIT_URL
} from '../data/siteData';
import type { ThemeId } from '../types';
import { ColorChanger } from './ColorChanger';
import { Footer } from './Footer';

interface ContactSectionProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function ContactSection({ themeId, onSelectTheme }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'err'>('idle');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (honeypot.trim() !== '') return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedSubject || !trimmedMessage) {
      setStatusKind('err');
      setStatusMessage('Please fill out all fields before sending.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStatusKind('err');
      setStatusMessage('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setStatusKind('idle');
    setStatusMessage('Sending your message...');

    try {
      const formData = new FormData();
      formData.append('name', trimmedName);
      formData.append('email', trimmedEmail);
      formData.append('subject', trimmedSubject);
      formData.append('message', trimmedMessage);
      formData.append('_subject', `New message from ${trimmedName}: ${trimmedSubject}`);
      formData.append('_captcha', 'false');
      formData.append('_template', 'table');
      formData.append('_next', window.location.href);
      formData.append('_honey', honeypot);

      const response = await fetch(FORMSUBMIT_URL, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });

      const payload: unknown = await response.json().catch(() => null);
      const record =
        payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
      const responseMsg = typeof record?.message === 'string' ? record.message : '';
      const isSuccess =
        response.ok &&
        (record?.success === true ||
          record?.success === 'true' ||
          responseMsg.toLowerCase().includes('success'));

      if (responseMsg.toLowerCase().includes('activation')) {
        setStatusKind('err');
        setStatusMessage(
          'Form activation is pending. Please check the recipient inbox to confirm FormSubmit.'
        );
        return;
      }

      if (isSuccess) {
        setStatusKind('ok');
        setStatusMessage('Thank you! Your message has been sent.');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        return;
      }

      setStatusKind('err');
      setStatusMessage(
        responseMsg || 'Unable to send message right now. Please try emailing directly.'
      );
    } catch {
      setStatusKind('err');
      setStatusMessage('Network error while sending. Please try emailing directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" aria-label="Contact">
      <ColorChanger themeId={themeId} onSelectTheme={onSelectTheme} />

      <div className="contact-header">
        Contact <span className="color">Me</span>
        <div className="contact-header-caption">
          <span className="color">Get</span> In Touch.
        </div>
      </div>

      <div className="contact-content">
        <div className="contact-form">
          <div className="form-header">Message Me</div>
          <form onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              name="_honey"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(event) => setHoneypot(event.target.value)}
              style={{ display: 'none' }}
            />

            <div className="input-line">
              <input
                id="name"
                type="text"
                placeholder="Name"
                aria-label="Your name"
                className="input-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <input
                id="email"
                type="email"
                placeholder="Email"
                aria-label="Your email address"
                className="input-name"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <input
              type="text"
              id="subject"
              placeholder="Subject"
              aria-label="Subject"
              className="input-subject"
              required
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />

            <textarea
              id="body"
              className="input-textarea"
              placeholder="Message"
              aria-label="Your message"
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />

            <button type="submit" id="submit" disabled={submitting}>
              {submitting ? 'Sending...' : 'Submit'}
            </button>

            <p
              className={
                statusKind === 'ok'
                  ? 'form-status ok'
                  : statusKind === 'err'
                    ? 'form-status err'
                    : 'form-status'
              }
              role="status"
              aria-live="polite"
            >
              {statusMessage}
            </p>
          </form>
        </div>

        <div className="contact-info">
          <div className="contact-info-header">Contact Info</div>
          <div className="contact-info-content">
            <div className="contact-info-content-line">
              <img src="/images/icon-name.png" className="icon" alt="Name" />
              <div className="contact-info-icon-text">
                <h6>Name</h6>
                <p>Mukesh B</p>
              </div>
            </div>

            <div className="contact-info-content-line">
              <img src="/images/icon-location.png" className="icon" alt="Location" />
              <div className="contact-info-icon-text">
                <h6>Location</h6>
                <p>{CONTACT_LOCATION}</p>
              </div>
            </div>

            <div className="contact-info-content-line">
              <img src="/images/icon-phone.png" className="icon" alt="Phone" />
              <div className="contact-info-icon-text">
                <h6>Call</h6>
                <p>
                  <a href={`tel:${CONTACT_PHONE_RAW}`} className="contact-link">
                    {CONTACT_PHONE_DISPLAY}
                  </a>
                </p>
              </div>
            </div>

            <div className="contact-info-content-line">
              <img src="/images/icon-email.png" className="icon" alt="Email" />
              <div className="contact-info-icon-text">
                <h6>Email</h6>
                <p>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="contact-link">
                    {CONTACT_EMAIL}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </section>
  );
}
