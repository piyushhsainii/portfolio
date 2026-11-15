import React, { useState } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';

export default function ProjectInquiry() {
  const [draft, setDraft] = useState({ name: '', email: '', service: 'A website', brief: '' });
  const update = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setDraft(previous => ({ ...previous, [event.target.name]: event.target.value }));
  };
  const createDraft = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = `Hello Piyush,\n\nI'm ${draft.name}. I'd like to discuss ${draft.service.toLowerCase()}.\n\n${draft.brief}\n\nReply to: ${draft.email}`;
    window.location.href = `mailto:sainipiyush8860@gmail.com?subject=${encodeURIComponent(`${draft.service} — project enquiry`)}&body=${encodeURIComponent(body)}`;
  };
  return <section id="inquiry" className="aether-inquiry" aria-labelledby="inquiry-title">
    <div className="inquiry-intro">
      <p className="aether-section-label">YOUR NEXT CHAPTER</p>
      <h2 id="inquiry-title">Let’s give your<br/>idea a little space.</h2>
      <p>A new identity, a better website, or an experience that feels like you. Tell me what you have in mind.</p>
      <a className="aether-text-link" href="mailto:sainipiyush8860@gmail.com"><Mail size={18}/> Email Piyush directly <ArrowUpRight size={18}/></a>
      <p className="inquiry-email">sainipiyush8860@gmail.com</p>
    </div>
    <form className="inquiry-form" onSubmit={createDraft}>
      <div className="inquiry-fields">
        <label>Your name<input name="name" autoComplete="name" required maxLength={100} value={draft.name} onChange={update}/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={200} value={draft.email} onChange={update}/></label>
      </div>
      <label>What are you thinking about?<select name="service" value={draft.service} onChange={update}><option>A website</option><option>A brand identity</option><option>Interactive motion</option><option>A little of everything</option></select></label>
      <label>A little about your project<textarea name="brief" rows={4} required maxLength={4000} placeholder="What are you creating, and what would you like to change?" value={draft.brief} onChange={update}/></label>
      <div className="inquiry-submit"><button className="aether-primary-action" type="submit">Create email enquiry <ArrowUpRight size={18}/></button><p>Opens a draft in your email app.</p></div>
    </form>
  </section>;
}
