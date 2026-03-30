import React, { useEffect, useMemo, useState } from "react";

const API_BASE_URL = "https://homeopathy-backend-kpi7.onrender.com";

function Appointment() {
  const today = useMemo(() => new Date().toISOString().split("T")[0], []);
  const tomorrow = useMemo(() => {
    const nextDay = new Date();
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay.toISOString().split("T")[0];
  }, []);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    date: today,
    time: "",
    problem: ""
  });
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookedAppointments, setBookedAppointments] = useState([]);
  const [availability, setAvailability] = useState({});

  useEffect(() => {
    const loadAvailability = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/availability`);
        if (!response.ok) return;
        const data = await response.json();
        setAvailability(data);
      } catch {
        setAvailability({});
      }
    };

    loadAvailability();
  }, []);

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/appointments/summary`);
        if (!response.ok) return;
        const data = await response.json();
        const normalizedAppointments = Object.entries(data).flatMap(([date, times]) =>
          Array.isArray(times) ? times.map((time) => ({ date, time })) : []
        );
        setBookedAppointments(normalizedAppointments);
      } catch {
        setBookedAppointments([]);
      }
    };

    loadAppointments();
  }, []);

  const timeOptions = useMemo(() => {
    const availableForDate = availability[form.date] || [];
    const bookedForDate = bookedAppointments.filter((item) => item.date === form.date).map((item) => item.time);
    return availableForDate.filter((slot) => !bookedForDate.includes(slot));
  }, [availability, bookedAppointments, form.date]);

  useEffect(() => {
    if (!timeOptions.includes(form.time)) {
      setForm((currentForm) => ({
        ...currentForm,
        time: ""
      }));
    }
  }, [timeOptions, form.time]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

    if (status.message) {
      setStatus({ type: "", message: "" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const res = await fetch(`${API_BASE_URL}/appointment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "अपॉइंटमेंट बुक करता आली नाही.");
      }

      setStatus({
        type: "success",
        message: data.message || "अपॉइंटमेंट यशस्वीरित्या बुक झाली."
      });
      setBookedAppointments((current) => [...current, form]);
      setForm({
        name: "",
        phone: "",
        date: today,
        time: "",
        problem: ""
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "अपॉइंटमेंट बुक करताना काही त्रुटी आली."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-content">
      <section className="content-hero appointment-hero">
        <div className="appointment-hero__copy">
          <p className="section-tag">अपॉइंटमेंट बुकिंग</p>
          <h1>आज किंवा उद्यासाठी अपॉइंटमेंट</h1>
        </div>
        <p className="content-hero__text appointment-hero__text">
          रुग्णांना फक्त उपलब्ध वेळांमधून अपॉइंटमेंट निवडता येते, त्यामुळे
          बुकिंग प्रक्रिया सोपी आणि स्पष्ट राहते.
        </p>
      </section>

      <section className="appointment-layout">
        <article className="info-card info-card--large">
          <h2>भेटीपूर्वी लक्षात ठेवा</h2>
          <ul className="clean-list">
            <li>अपॉइंटमेंट फक्त आज आणि उद्यासाठी उपलब्ध आहे.</li>
            <li>रुग्णांना फक्त उपलब्ध वेळा दाखवल्या जातात.</li>
            <li>कन्फर्मेशनसाठी वापरता येईल असा मोबाईल नंबर द्या.</li>
          </ul>
        </article>

        <form className="appointment-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="field">
              <span>रुग्णाचे नाव</span>
              <input
                name="name"
                placeholder="पूर्ण नाव लिहा"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>मोबाईल नंबर</span>
              <input
                name="phone"
                placeholder="मोबाईल नंबर लिहा"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>अपॉइंटमेंट तारीख</span>
              <input
                type="date"
                name="date"
                min={today}
                max={tomorrow}
                value={form.date}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>अपॉइंटमेंट वेळ</span>
              <select
                name="time"
                value={form.time}
                onChange={handleChange}
                required
              >
                <option value="">वेळ निवडा</option>
                {timeOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>

          {!timeOptions.length ? (
            <p className="status-message status-message--error">
              या तारखेसाठी कोणतीही वेळ उपलब्ध नाही. कृपया दुसरी तारीख निवडा.
            </p>
          ) : null}

          <label className="field">
            <span>आरोग्य समस्या</span>
            <textarea
              name="problem"
              placeholder="तुमची लक्षणे किंवा समस्या थोडक्यात लिहा"
              value={form.problem}
              onChange={handleChange}
              rows="5"
              required
            />
          </label>

          {status.message ? (
            <p className={status.type === "success" ? "status-message status-message--success" : "status-message status-message--error"}>
              {status.message}
            </p>
          ) : null}

          <button className="button button--primary button--wide" disabled={isSubmitting}>
            {isSubmitting ? "बुकिंग चालू आहे..." : "अपॉइंटमेंट बुक करा"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default Appointment;
