import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Field } from '../../components/UI';

const EMPTY = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const toast = useToast();
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    try {
      const { data } = await api.post('/public/contact', f);
      toast.success(data.message);
      setF(EMPTY);
    } catch (err) {
      setErrs(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-banner"><div className="container"><h1>Contact Us</h1><p>Questions or feedback? Send us a message and we will get back to you.</p></div></div>
      <div className="container section">
        <div className="grid contact-grid">
          <div className="stack">
            <div className="card row"><MapPin color="#f28c28" /><div><b>Address</b><div className="muted small">Ahmedabad, Gujarat, India</div></div></div>
            <div className="card row"><Phone color="#f28c28" /><div><b>Phone</b><div className="muted small">+91 98765 43210</div></div></div>
            <div className="card row"><Mail color="#f28c28" /><div><b>Email</b><div className="muted small">support@nirmansetu.com</div></div></div>
          </div>
          <form className="card" onSubmit={submit}>
            <h3>Send a message</h3>
            <div className="form-grid">
              <Field label="Your name" required error={errs.name}><input className="input" value={f.name} onChange={set('name')} required /></Field>
              <Field label="Email" required error={errs.email}><input className="input" type="email" value={f.email} onChange={set('email')} required /></Field>
              <div className="full"><Field label="Subject" required error={errs.subject}><input className="input" value={f.subject} onChange={set('subject')} required /></Field></div>
              <div className="full"><Field label="Message" required error={errs.message}><textarea className="input" value={f.message} onChange={set('message')} required minLength={10} /></Field></div>
            </div>
            <div className="form-actions"><button className="btn btn-primary" disabled={busy}><Send size={16} /> {busy ? 'Sending...' : 'Send message'}</button></div>
          </form>
        </div>
      </div>
    </>
  );
}
