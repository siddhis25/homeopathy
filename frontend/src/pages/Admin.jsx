import React, { useEffect, useMemo, useState } from "react";

const API_BASE_URL = "https://homeopathy-backend-kpi7.onrender.com";
const DOCTOR_TOKEN_KEY = "doctorAdminToken";

function Admin() {
  const today = useMemo(() => new Date().toISOString().split("T")[0], []);
  const tomorrow = useMemo(() => {
    const nextDay = new Date();
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay.toISOString().split("T")[0];
  }, []);

  const slotOptions = ["10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "5:00 PM", "5:30 PM", "6:00 PM"];
  const statusOptions = [
    { value: "booked", label: "बुक" },
    { value: "confirmed", label: "कन्फर्म" },
    { value: "completed", label: "पूर्ण" },
    { value: "cancelled", label: "रद्द" },
  ];

  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [token, setToken] = useState(() => window.localStorage.getItem(DOCTOR_TOKEN_KEY) || "");
  const [appointments, setAppointments] = useState([]);
  const [availability, setAvailability] = useState({});
  const [loginStatus, setLoginStatus] = useState("");
  const [adminStatus, setAdminStatus] = useState("");
  const [editState, setEditState] = useState({});

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    if (!token) return;

    const loadAdminData = async () => {
      try {
        const [availabilityResponse, appointmentsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/admin/availability`, { headers: authHeaders }),
          fetch(`${API_BASE_URL}/admin/appointments`, { headers: authHeaders })
        ]);

        if (availabilityResponse.status === 401 || appointmentsResponse.status === 401) {
          window.localStorage.removeItem(DOCTOR_TOKEN_KEY);
          setToken("");
          setLoginStatus("सेशन संपले आहे. कृपया पुन्हा लॉगिन करा.");
          return;
        }

        const availabilityData = await availabilityResponse.json();
        const appointmentsData = await appointmentsResponse.json();
        setAvailability(availabilityData);
        setAppointments(Array.isArray(appointmentsData) ? appointmentsData : []);
        setEditState({});
      } catch {
        setAdminStatus("माहिती लोड करता आली नाही.");
      }
    };

    loadAdminData();
  }, [token]);

  const handleCredentialChange = (event) => {
    setCredentials({
      ...credentials,
      [event.target.name]: event.target.value
    });
    if (loginStatus) setLoginStatus("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginStatus("");

    try {
      const response = await fetch(`${API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(credentials)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "लॉगिन अयशस्वी.");
      }

      window.localStorage.setItem(DOCTOR_TOKEN_KEY, data.token);
      setToken(data.token);
      setCredentials({ username: "", password: "" });
      setLoginStatus("लॉगिन यशस्वी.");
    } catch (error) {
      setLoginStatus(error.message || "लॉगिन अयशस्वी.");
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem(DOCTOR_TOKEN_KEY);
    setToken("");
    setAppointments([]);
    setAvailability({});
    setLoginStatus("");
    setAdminStatus("");
  };

  const toggleSlot = async (date, slot) => {
    const currentSlots = availability[date] || [];
    const nextSlots = currentSlots.includes(slot)
      ? currentSlots.filter((item) => item !== slot)
      : [...currentSlots, slot].sort((left, right) => slotOptions.indexOf(left) - slotOptions.indexOf(right));

    try {
      const response = await fetch(`${API_BASE_URL}/admin/availability`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders
        },
        body: JSON.stringify({
          date,
          slots: nextSlots
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "उपलब्धता अपडेट करता आली नाही.");
      }

      setAvailability(data.availability || {});
      setAdminStatus("उपलब्धता अपडेट झाली.");
    } catch (error) {
      setAdminStatus(error.message || "उपलब्धता अपडेट करता आली नाही.");
    }
  };

  const createWhatsappLink = async (appointment) => {
    const params = new URLSearchParams({
      phone: appointment.phone,
      name: appointment.name,
      appointment_date: appointment.date,
      time: appointment.time
    });

    try {
      const response = await fetch(`${API_BASE_URL}/admin/reminder-link?${params.toString()}`, {
        headers: authHeaders
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "व्हॉट्सअ‍ॅप लिंक तयार करता आली नाही.");
      }

      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setAdminStatus(error.message || "व्हॉट्सअ‍ॅप लिंक तयार करता आली नाही.");
    }
  };

  const handleEditChange = (appointmentId, field, value) => {
    setEditState((current) => ({
      ...current,
      [appointmentId]: {
        date: current[appointmentId]?.date || appointments.find((item) => item.id === appointmentId)?.date || today,
        time: current[appointmentId]?.time || appointments.find((item) => item.id === appointmentId)?.time || "",
        [field]: value
      }
    }));
  };

  const handleReschedule = async (appointment) => {
    const payload = editState[appointment.id] || {
      date: appointment.date,
      time: appointment.time
    };

    try {
      const response = await fetch(`${API_BASE_URL}/admin/appointments/${appointment.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "अपॉइंटमेंट बदलता आली नाही.");
      }

      setAppointments(Array.isArray(data.appointments) ? data.appointments : []);
      setAdminStatus("अपॉइंटमेंटची वेळ बदलली.");
      setEditState((current) => {
        const next = { ...current };
        delete next[appointment.id];
        return next;
      });
    } catch (error) {
      setAdminStatus(error.message || "अपॉइंटमेंट बदलता आली नाही.");
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/appointments/${appointmentId}`, {
        method: "DELETE",
        headers: authHeaders
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "अपॉइंटमेंट रद्द करता आली नाही.");
      }

      setAppointments(Array.isArray(data.appointments) ? data.appointments : []);
      setAdminStatus("अपॉइंटमेंट रद्द झाली.");
    } catch (error) {
      setAdminStatus(error.message || "अपॉइंटमेंट रद्द करता आली नाही.");
    }
  };

  const handleStatusChange = async (appointmentId, nextStatus) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/appointments/${appointmentId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders
        },
        body: JSON.stringify({ status: nextStatus })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "स्थिती अपडेट करता आली नाही.");
      }

      setAppointments(Array.isArray(data.appointments) ? data.appointments : []);
      setAdminStatus("अपॉइंटमेंटची स्थिती अपडेट झाली.");
    } catch (error) {
      setAdminStatus(error.message || "स्थिती अपडेट करता आली नाही.");
    }
  };

  const groupedAppointments = [
    { title: "आजच्या अपॉइंटमेंट्स", date: today },
    { title: "उद्याच्या अपॉइंटमेंट्स", date: tomorrow }
  ];

  if (!token) {
    return (
      <div className="page-content">
        <section className="content-hero admin-hero">
          <div className="admin-hero__copy">
            <p className="section-tag">डॉक्टर विभाग</p>
            <h1>डॉक्टरांसाठी सुरक्षित लॉगिन</h1>
          </div>
          <p className="content-hero__text admin-hero__text">
            अपॉइंटमेंट, वेळ व्यवस्थापन आणि स्मरण संदेश या सुविधा डॉक्टरांसाठी मर्यादित आहेत.
          </p>
        </section>

        <form className="appointment-form admin-login-form" onSubmit={handleLogin}>
          <h2>डॉक्टर लॉगिन</h2>
          <label className="field">
            <span>युजरनेम</span>
            <input
              name="username"
              value={credentials.username}
              onChange={handleCredentialChange}
              placeholder="doctor"
              required
            />
          </label>
          <label className="field">
            <span>पासवर्ड</span>
            <input
              type="password"
              name="password"
              value={credentials.password}
              onChange={handleCredentialChange}
              placeholder="पासवर्ड लिहा"
              required
            />
          </label>
          {loginStatus ? <p className="status-message status-message--error">{loginStatus}</p> : null}
          <button className="button button--primary button--wide">लॉगिन</button>
          <p className="admin-help-text">
            सध्या डिफॉल्ट लॉगिन `doctor` / `doctor123` आहे. उत्पादन वापरापूर्वी ते बदलावे.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="page-content">
      <section className="content-hero admin-hero">
        <div className="admin-hero__copy">
          <p className="section-tag">डॉक्टर विभाग</p>
          <h1>अपॉइंटमेंट आणि वेळ व्यवस्थापन</h1>
        </div>
        <div className="admin-toolbar">
          <p className="content-hero__text admin-hero__text">
            येथे अपॉइंटमेंट्स, उपलब्ध वेळा आणि व्हॉट्सअ‍ॅप स्मरण संदेश व्यवस्थापित करता येतात.
          </p>
          <button type="button" className="button button--secondary" onClick={handleLogout}>लॉगआउट</button>
        </div>
      </section>

      {adminStatus ? <p className="status-message status-message--success">{adminStatus}</p> : null}

      <section className="info-grid admin-actions">
        <article className="info-card">
          <h2>डॉक्टर प्रवेश</h2>
          <ul className="clean-list">
            <li>आज आणि उद्याच्या अपॉइंटमेंट्स पाहणे</li>
            <li>उपलब्ध वेळा उघडणे किंवा बंद करणे</li>
            <li>रुग्णांना व्हॉट्सअ‍ॅप स्मरण संदेश पाठवणे</li>
          </ul>
        </article>
        <article className="info-card">
          <h2>सुरक्षा</h2>
          <ul className="clean-list">
            <li>अ‍ॅडमिन रूट्ससाठी टोकन आवश्यक आहे</li>
            <li>रुग्णांना डॉक्टरांची अपॉइंटमेंट माहिती दिसत नाही</li>
            <li>अधिक सुरक्षित लॉगिन आणि डेटाबेस व्यवस्थापन पुढील टप्पा आहे</li>
          </ul>
        </article>
        <article className="info-card">
          <h2>स्मरण संदेश</h2>
          <p>प्रत्येक अपॉइंटमेंटसाठी व्हॉट्सअ‍ॅप स्मरण संदेश उघडता येतो.</p>
        </article>
      </section>

      <section className="two-column-layout">
        {[today, tomorrow].map((date) => (
          <article key={date} className="info-card info-card--large">
            <h2>{date === today ? "आजची उपलब्ध वेळ" : "उद्याची उपलब्ध वेळ"}</h2>
            <div className="slot-grid">
              {slotOptions.map((slot) => {
                const active = (availability[date] || []).includes(slot);
                return (
                  <button
                    key={`${date}-${slot}`}
                    type="button"
                    className={active ? "slot-chip slot-chip--active" : "slot-chip"}
                    onClick={() => toggleSlot(date, slot)}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      <section className="page-content">
        {groupedAppointments.map((group) => {
          const items = appointments.filter((appointment) => appointment.date === group.date);

          return (
            <article key={group.date} className="info-card info-card--large">
              <h2>{group.title}</h2>
              {!items.length ? (
                <p>अजून कोणतीही अपॉइंटमेंट बुक झालेली नाही.</p>
              ) : (
                <div className="admin-list">
                  {items.map((appointment, index) => (
                    <div key={`${appointment.phone}-${index}`} className="admin-list__item">
                      <div>
                        <strong>{appointment.name}</strong>
                        <p>
                          <span className={`status-pill status-pill--${appointment.status || "booked"}`}>
                            {statusOptions.find((item) => item.value === (appointment.status || "booked"))?.label || "बुक"}
                          </span>
                        </p>
                        <p>{appointment.time} | {appointment.phone}</p>
                        <p>{appointment.problem}</p>
                      </div>
                      <div className="admin-list__actions admin-list__actions--stack">
                        <div className="reschedule-controls">
                          <select
                            value={appointment.status || "booked"}
                            onChange={(event) => handleStatusChange(appointment.id, event.target.value)}
                          >
                            {statusOptions.map((status) => (
                              <option key={status.value} value={status.value}>{status.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="reschedule-controls">
                          <select
                            value={editState[appointment.id]?.date || appointment.date}
                            onChange={(event) => handleEditChange(appointment.id, "date", event.target.value)}
                          >
                            <option value={today}>आज</option>
                            <option value={tomorrow}>उद्या</option>
                          </select>
                          <select
                            value={editState[appointment.id]?.time || appointment.time}
                            onChange={(event) => handleEditChange(appointment.id, "time", event.target.value)}
                          >
                            {slotOptions.map((slot) => (
                              <option key={slot} value={slot}>{slot}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="button button--secondary"
                            onClick={() => handleReschedule(appointment)}
                          >
                            वेळ बदला
                          </button>
                        </div>
                        <a className="button button--secondary" href={`tel:${appointment.phone}`}>कॉल करा</a>
                        <button
                          type="button"
                          className="button button--primary"
                          onClick={() => createWhatsappLink(appointment)}
                        >
                          व्हॉट्सअ‍ॅप स्मरण
                        </button>
                        <button
                          type="button"
                          className="button button--danger"
                          onClick={() => handleCancelAppointment(appointment.id)}
                        >
                          अपॉइंटमेंट रद्द
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default Admin;
