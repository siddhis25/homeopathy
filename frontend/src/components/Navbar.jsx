import React from "react";
import { NavLink } from "react-router-dom";

function Navbar() {
  return (
    <header className="site-header">
      <div className="site-header__top">
        <div className="site-brand">
          <span className="site-brand__eyebrow">डॉ. सुशांत श्रीकांत सुतार</span>
          <NavLink to="/" className="site-brand__name">
            <span className="brand-lockup">
              <span className="brand-lockup__green">Dr.</span>
              <span className="brand-lockup__blue">Sutar&apos;s</span>
            </span>
            <span className="site-brand__marathi">सिद्धी होमिओपॅथी</span>
          </NavLink>
        </div>
      </div>

      <nav className="site-nav" aria-label="Primary">
        <NavLink to="/" className={({ isActive }) => isActive ? "nav-link nav-link--active" : "nav-link"}>मुख्यपृष्ठ</NavLink>
        <NavLink to="/about" className={({ isActive }) => isActive ? "nav-link nav-link--active" : "nav-link"}>माहिती</NavLink>
        <NavLink to="/appointment" className={({ isActive }) => isActive ? "nav-link nav-link--active" : "nav-link"}>अपॉइंटमेंट</NavLink>
        <NavLink to="/admin" className={({ isActive }) => isActive ? "nav-link nav-link--active" : "nav-link"}>डॉक्टर विभाग</NavLink>
      </nav>
    </header>
  );
}

export default Navbar;
