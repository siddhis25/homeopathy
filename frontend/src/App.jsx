import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import About from "./pages/About";
import Appointment from "./pages/Appointment";
import Admin from "./pages/Admin";
import Navbar from "./components/Navbar";

function App(){
  return (
    <Router>
      <div className="app-shell">
        <Navbar />
        <main className="page-shell">
          <Routes>
            <Route path="/" element={<Home/>}/>
            <Route path="/about" element={<About/>}/>
            <Route path="/appointment" element={<Appointment/>}/>
            <Route path="/admin" element={<Admin/>}/>
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App;
