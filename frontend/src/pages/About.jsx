import React from "react";

function About() {
  const values = [
    "रुग्णांचे शांतपणे ऐकून लक्षणे समजून घेणे",
    "प्रकृती, इतिहास आणि लक्षणांनुसार उपचार नियोजन",
    "फॉलो-अपसाठी स्पष्ट मार्गदर्शन आणि सातत्यपूर्ण काळजी",
  ];

  const achievements = [
    "स्थानिक पातळीवर विश्वास निर्माण केलेली सिद्धी होमिओपॅथी सेवा",
    "रुग्णांसाठी निश्चित वेळ आणि सोपी अपॉइंटमेंट व्यवस्था",
    "कुटुंबाभिमुख आणि विश्वासार्ह उपचार सेवा",
  ];

  const experience = [
    "डॉक्टर परिचय आणि क्लिनिकची उपचार पद्धती",
    "नवीन रुग्णांसाठी विश्वास देणारी माहिती",
    "दैनंदिन आणि दीर्घकालीन त्रासांसाठी मार्गदर्शन",
  ];

  const certifications = [
    "डॉक्टर पदवी आणि नोंदणी प्रमाणपत्र",
    "होमिओपॅथी प्रॅक्टिस प्रमाणपत्र",
    "क्लिनिक व आरोग्यविषयक मान्यता कागदपत्रे",
  ];

  const posterDetails = [
    "क्लिनिक नाव: Dr. Sutar's Siddhi Homeopathy",
    "अपॉइंटमेंटसाठी: 7249366084",
    "वेळ: 10:00 AM ते 4:00 PM",
    "शनिवार आणि रविवार बंद",
  ];

  return (
    <div className="page-content">
      <section className="content-hero about-hero">
        <div className="about-hero__copy">
          <p className="section-tag">डॉक्टर प्रोफाइल</p>
          <h1>डॉ. सुशांत श्रीकांत सुतार यांची माहिती</h1>
        </div>
        <p className="content-hero__text about-hero__text">
          रुग्णांना डॉक्टरांचा परिचय, उपचार पद्धती, क्लिनिक वेळा आणि प्रमाणपत्रांची माहिती
          एकाच ठिकाणी स्पष्टपणे मिळावी यासाठी हा विभाग तयार केला आहे.
        </p>
      </section>

      <section className="poster-board">
        <div className="poster-board__left">
          <p>डॉ. सुशांत सुतार</p>
          <span>एम. डी. (होमिओ)</span>
          <small>अपॉइंटमेंटसाठी</small>
          <strong>7249366084</strong>
        </div>
        <div className="poster-board__right">
          <span className="brand-lockup">
            <span className="brand-lockup__green">Dr.</span>
            <span className="brand-lockup__blue">Sutar&apos;s</span>
          </span>
          <h2>सिद्धी होमिओपॅथी</h2>
          <p>वेळ 10:00 AM ते 4:00 PM</p>
          <small>शनिवार आणि रविवार बंद</small>
        </div>
      </section>

      <section className="two-column-layout">
        <article className="info-card info-card--large">
          <h2>डॉक्टर परिचय</h2>
          <p>
            डॉ. सुशांत श्रीकांत सुतार यांच्या नेतृत्वाखाली सिद्धी होमिओपॅथीमध्ये
            रुग्णांचे शांतपणे ऐकून योग्य उपचार मार्गदर्शन दिले जाते.
          </p>
          <ul className="clean-list">
            {experience.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="info-card info-card--large">
          <h2>उपलब्धी</h2>
          <ul className="clean-list">
            {achievements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      </section>

      <section className="info-grid">
        <article className="info-card info-card--large">
          <h2>उपचार पद्धती</h2>
          <ul className="clean-list">
            {values.map((value) => (
              <li key={value}>{value}</li>
            ))}
          </ul>
        </article>

        <article className="info-card info-card--large">
          <h2>क्लिनिक माहिती</h2>
          <ul className="clean-list">
            {posterDetails.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </article>

        <article className="info-card info-card--large">
          <h2>प्रमाणपत्रे</h2>
          <ul className="clean-list">
            {certifications.map((certificate) => (
              <li key={certificate}>{certificate}</li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}

export default About;
