import React from "react";

function Home() {
  const treatmentColumns = [
    [
      "दमा",
      "सांधेदुखी",
      "मणका व कंबर दुखी",
      "मुळव्याध",
      "केस समस्या",
      "त्वचा व सौंदर्य समस्या",
      "वंधत्व, मासिक पाळीच्या तक्रारी",
    ],
    [
      "मधुमेह",
      "मुतखडा",
      "पित्ताशयातील खडा",
      "जुनाट सर्दी",
      "पोटविकार",
      "मानसिक आजार",
      "थायरॉईड समस्या",
      "लहान मुलांचे आजार",
    ],
  ];

  const trustPoints = [
    {
      title: "डॉक्टरांची स्पष्ट माहिती",
      text: "रुग्णांना डॉ. सुशांत श्रीकांत सुतार यांची माहिती आणि क्लिनिकची सेवा सहज समजते.",
    },
    {
      title: "सोपे बुकिंग",
      text: "रुग्ण वेबसाइटवरून थेट आज किंवा उद्याची अपॉइंटमेंट घेऊ शकतात.",
    },
    {
      title: "फॉलो-अप सुविधा",
      text: "क्लिनिक अपॉइंटमेंट पाहू शकते, वेळ व्यवस्थापित करू शकते आणि स्मरण संदेश पाठवू शकते.",
    },
  ];

  const quickInfo = [
    { label: "डॉक्टर", value: "डॉ. सुशांत श्रीकांत सुतार" },
    { label: "क्लिनिक", value: "Dr. Sutar's Siddhi Homeopathy" },
    { label: "संपर्क", value: "7249366084" },
    { label: "वेळ", value: "10:00 AM ते 4:00 PM" },
    { label: "बंद", value: "शनिवार आणि रविवार" },
  ];

  const treatmentResults = [
    {
      title: "त्वचेवरील रंगद्रव्य सुधारणा",
      text: "त्वचेवरील रंगद्रव्य समस्येमध्ये उपचारानंतर दिसणारी सुधारणा.",
      image: "/images/skin-pigmentation-improvement.png",
    },
    {
      title: "केस वाढीतील सुधारणा",
      text: "केस आणि टाळूच्या उपचारांनंतर दिसणारी प्रगती.",
      image: "/images/hair-regrowth-progress.png",
    },
    {
      title: "कान व त्वचा सुधारणा",
      text: "कानाभोवती आणि त्वचेवरील उपचारानंतर दिसणारी सुधारणा.",
      image: "/images/ear-and-skin-recovery.png",
    },
  ];

  return (
    <div className="page-content">
      <section className="home-hero">
        <div className="home-hero__copy">
          <p className="section-tag">व्यावसायिक होमिओपॅथी सेवा</p>
          <div className="poster-title">
            <span className="brand-lockup">
              <span className="brand-lockup__green">Dr.</span>
              <span className="brand-lockup__blue">Sutar&apos;s</span>
            </span>
            <h1>सिद्धी होमिओपॅथीमध्ये विश्वासार्ह आणि रुग्णाभिमुख उपचार सेवा.</h1>
          </div>
          <p className="home-hero__lead">
            डॉक्टरांची माहिती, उपचार विभाग आणि अपॉइंटमेंट सुविधा एकाच ठिकाणी
            सहज उपलब्ध करून देणारी ही माहितीपूर्ण क्लिनिक वेबसाइट आहे.
          </p>

          <div className="home-hero__actions">
            <a className="button button--primary" href="/appointment">अपॉइंटमेंट बुक करा</a>
            <a className="button button--secondary" href="/about">डॉक्टरांची माहिती पहा</a>
          </div>

          <div className="home-hero__note">
            <strong>अपॉइंटमेंट वेळ:</strong> 10:00 AM ते 4:00 PM
            <span>शनिवार आणि रविवार बंद</span>
          </div>
        </div>

        <aside className="home-hero__panel">
          <article className="summary-card summary-card--brand">
            <p className="mini-label">क्लिनिक सारांश</p>
            <h2>स्पष्ट वेळा, मार्गदर्शक उपचार आणि सोपी अपॉइंटमेंट सुविधा असलेली वैयक्तिक होमिओपॅथी सेवा.</h2>
            <p>
              सिद्धी होमिओपॅथीमध्ये रुग्णांना डॉक्टर, उपचार विभाग, क्लिनिक वेळा
              आणि बुकिंग प्रक्रिया आधीच समजून घेण्याची सुविधा दिली आहे.
            </p>
          </article>

          <article className="summary-card">
            <p className="mini-label">त्वरित माहिती</p>
            <div className="quick-info-list">
              {quickInfo.map((item) => (
                <div key={item.label} className="quick-info-list__item">
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </article>
        </aside>
      </section>

      <section className="info-grid">
        {trustPoints.map((item) => (
          <article key={item.title} className="info-card">
            <h2>{item.title}</h2>
            <p>{item.text}</p>
          </article>
        ))}
      </section>

      <section className="home-section">
        <div className="home-section__intro">
          <p className="section-tag">उपचार विभाग</p>
          <h2>उपचारासाठी प्रमुख तक्रारी आणि आजार.</h2>
          <p>
            खालील आजार आणि तक्रारींसाठी रुग्ण क्लिनिकमध्ये उपचार आणि सल्ला घेऊ शकतात.
          </p>
        </div>

        <div className="treatment-board">
          {treatmentColumns.map((column, index) => (
            <div key={`column-${index}`} className="treatment-board__column">
              {column.map((area) => (
                <article key={area} className="treatment-card">
                  <h3>{area}</h3>
                </article>
              ))}
            </div>
          ))}
        </div>

        <article className="advisory-card">
          <h3>औषधे चालू असताना सर्व व्यसनांपासून दूर राहावे.</h3>
          <p>
            उदा. तंबाखू, बिडी, दारू, सिगारेट, मिश्री इ. आपल्या कोणत्याही समस्या,
            होऊन गेलेले किंवा असलेले आजार, चालू असलेली औषधे याबद्दलची माहिती
            डॉक्टरांपासून लपवू नये.
          </p>
        </article>
      </section>

      <section className="home-section">
        <div>
          <p className="section-tag">उपचार परिणाम</p>
          <h2>उपचारांनंतर दिसणारी सुधारणा आणि परिणाम.</h2>
        </div>

        <div className="gallery-section">
          {treatmentResults.map((item) => (
            <article key={item.title} className="gallery-card">
              <div className="gallery-card__media gallery-card__media--result">
                <img src={item.image} alt={item.title} className="gallery-card__image" />
              </div>
              <div className="gallery-card__content">
                <h2>{item.title}</h2>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;
