import React, { useState } from 'react';
import './App.css';

function App() {
  const [darkMode, setDarkMode] = useState(true);

  const skills = [
    "Android Development", "Java & XML", "OOPS", "C / C++",
    "Python (Core) & Pandas", "Django & FastAPI", "LangGraph",
    "HTML5, CSS3 & JavaScript", "React"
  ];

  const projects = [
    {
      title: "TaskFlow – Smart Expense & Task Manager App",
      tech: "Android • Java • XML • SQLite/Room • MVVM",
      description:
        "A native Android productivity app helping users organize daily tasks and track personal expenses. Built with MVVM architecture, custom RecyclerView adapters, local push notifications, and offline data persistence.",
      github: "https://github.com"
    },
    {
      title: "AI Research & Data Pipeline Assistant",
      tech: "Python • FastAPI • LangGraph • Pandas",
      description:
        "An automated backend service and AI workflow engine to ingest, clean, and analyze CSV datasets. Features stateful multi-step agent nodes in LangGraph for report summarization exposed via RESTful FastAPI endpoints.",
      github: "https://github.com"
    },
    {
      title: "Musify – Music-Player Application",
      tech: "Android • Mobile UI/UX • Audio Streaming",
      description:
        "A modern music streaming experience combining the best features of popular platforms like Spotify and Resso with a unique user interface and smooth playback functionality.",
      github: "https://github.com"
    }
  ];

  return (
    <div className={darkMode ? "app dark" : "app light"}>
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">Sagar<span>.dev</span></div>
        <div className="nav-links">
          <a href="#about">About</a>
          <a href="#skills">Skills</a>
          <a href="#projects">Projects</a>
          <a href="#education">Education</a>
          <button className="theme-btn" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero" id="about">
        <h1>Hi, I'm <span className="highlight">Sagar Singh</span></h1>
        <p className="subtitle">
          Android & Python Backend Developer | AI Workflow Enthusiast
        </p>
        <p className="bio">
          Third-year BCA student passionate about building scalable mobile apps, 
          RESTful APIs, and intelligent AI pipelines.
        </p>
        <div className="hero-buttons">
          <a href="#projects" className="btn primary">View Projects</a>
          <a href="https://github.com" target="_blank" rel="noreferrer" className="btn secondary">
            GitHub (@SagarSingh125)
          </a>
          <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="btn secondary">
            LinkedIn (/Sagar Tomar)
          </a>
        </div>
      </header>

      {/* Skills Section */}
      <section className="section" id="skills">
        <h2>Technical Skills</h2>
        <div className="skills-grid">
          {skills.map((skill, index) => (
            <div key={index} className="skill-badge">
              {skill}
            </div>
          ))}
        </div>
      </section>

      {/* Projects Section */}
      <section className="section" id="projects">
        <h2>Featured Projects</h2>
        <div className="projects-grid">
          {projects.map((project, index) => (
            <div key={index} className="project-card">
              <h3>{project.title}</h3>
              <p className="tech-stack">{project.tech}</p>
              <p className="project-desc">{project.description}</p>
              <a href={project.github} target="_blank" rel="noreferrer" className="project-link">
                View on GitHub →
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Education Section */}
      <section className="section" id="education">
        <h2>Education</h2>
        <div className="edu-list">
          <div className="edu-card">
            <h3>Bachelor of Computer Applications (BCA)</h3>
            <p className="institution">Anand Engineering College, Agra</p>
            <p className="details">Current – Third Year On-Going | First Year CGPA: 8.20</p>
          </div>
          <div className="edu-card">
            <h3>Class XII (CBSE)</h3>
            <p className="institution">St. Andrews, Agra</p>
            <p className="details">Completed 2021 | Percentage: 79.2%</p>
          </div>
        </div>
      </section>

      {/* Footer / Contact */}
      <footer className="footer">
        <h2>Get In Touch</h2>
        <p>Email: <a href="mailto:sagart8923@gmail.com">sagart8923@gmail.com</a></p>
        <p>Phone: (+91) 7078568900</p>
        <p className="copyright">© {new Date().getFullYear()} Sagar Singh. Built with React.</p>
      </footer>
    </div>
  );
}

export default App;
