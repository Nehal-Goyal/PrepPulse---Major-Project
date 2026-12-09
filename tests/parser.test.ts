import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import skillsData from "../data/skills.json";
import {
  matchSkills,
  parseCertifications,
  parseExperience,
  parseProjects,
  parseResumeText,
  redactContactInfo,
  splitSections,
  type SkillDefinition,
} from "@/lib/parser";
import { extractTextFromBuffer, PDF_MIME_TYPE } from "@/lib/parser/extract-text";

const skillsList = skillsData as SkillDefinition[];

function readFixture(filename: string): string {
  return fs.readFileSync(path.join(process.cwd(), "tests", "fixtures", filename), "utf8");
}

describe("resume parser", () => {
  it("redacts emails and phone numbers while preserving years", () => {
    const input = "Contact: student@jecrc.edu | +91 98765 43210 | Batch 2022 - 2026";
    const redacted = redactContactInfo(input);
    expect(redacted).not.toContain("student@jecrc.edu");
    expect(redacted).not.toContain("98765");
    expect(redacted).toContain("[REDACTED_EMAIL]");
    expect(redacted).toContain("[REDACTED_PHONE]");
    expect(redacted).toContain("2022 - 2026");
  });

  it("splits standard resume sections case-insensitively using synonyms", () => {
    const text = readFixture("resume-standard.txt");
    const sections = splitSections(text);
    expect(sections.Education).toBeDefined();
    expect(sections.Skills).toBeDefined();
    expect(sections.Projects).toBeDefined();
    expect(sections.Experience).toBeDefined();
    expect(sections.Certifications).toBeDefined();
    expect(sections.Achievements).toBeDefined();
  });

  it("matches skills via exact names and aliases (e.g. ReactJS -> React)", () => {
    const text = readFixture("resume-standard.txt");
    const sections = splitSections(text);
    const matched = matchSkills(sections, skillsList);
    const names = matched.map((m) => m.name);

    expect(names).toContain("React");
    expect(names).toContain("Next.js");
    expect(names).toContain("TypeScript");
    expect(names).toContain("PostgreSQL");
    expect(names).toContain("Docker");

    const reactMatch = matched.find((m) => m.name === "React");
    expect(reactMatch?.section).toBe("Skills");
    expect(reactMatch?.count).toBeGreaterThanOrEqual(1);
  });

  it("parses projects, internships, and certifications cleanly", () => {
    const text = readFixture("resume-data-ml.txt");
    const sections = splitSections(text);

    const projects = parseProjects(sections.Projects ?? "", skillsList);
    expect(projects.length).toBeGreaterThanOrEqual(1);
    expect(projects[0].title).toContain("Energy Load Forecaster");
    expect(projects[0].techSkills).toContain("Flask");
    expect(projects[0].techSkills).toContain("Docker");

    const internships = parseExperience(sections.Experience ?? "", skillsList);
    expect(internships.length).toBeGreaterThanOrEqual(1);
    expect(internships[0].title).toContain("Data Science Intern");
    expect(internships[0].techSkills).toContain("Pandas");

    const certs = parseCertifications(sections.Certifications ?? "");
    expect(certs).toEqual([
      "Deep Learning Specialization (Coursera)",
      "SQL for Data Analysis",
    ]);
  });

  it("handles resumes with no headings by falling back to General section", () => {
    const text = readFixture("resume-no-headings.txt");
    const parsed = parseResumeText(text, skillsList);
    expect(parsed.isScanned).toBe(false);
    expect(parsed.redactedText).not.toContain("ananya.sharma@college.edu");
    const skillNames = parsed.skills.map((s) => s.name);
    expect(skillNames).toContain("Java");
    expect(skillNames).toContain("Spring Boot");
    expect(skillNames).toContain("React");
    expect(skillNames).toContain("MySQL");
  });

  it("detects scanned or empty resumes", () => {
    const scanned = parseResumeText("   \n  123  ", skillsList);
    expect(scanned.isScanned).toBe(true);
    expect(scanned.skills).toHaveLength(0);
  });

  it("is deterministic: same input always produces the exact same output", () => {
    const text = readFixture("resume-standard.txt");
    const first = parseResumeText(text, skillsList);
    const second = parseResumeText(text, skillsList);
    expect(first).toEqual(second);
  });

  it("extracts and parses sample/sample-resume.pdf cleanly", async () => {
    const pdfBuffer = fs.readFileSync(
      path.join(process.cwd(), "sample", "sample-resume.pdf")
    );
    const { text, isScanned } = await extractTextFromBuffer(pdfBuffer, PDF_MIME_TYPE);
    expect(isScanned).toBe(false);

    const parsed = parseResumeText(text, skillsList);
    expect(parsed.redactedText).not.toContain("aarav.sharma@college.edu");
    expect(parsed.skills.map((s) => s.name)).toContain("React");
    expect(parsed.skills.map((s) => s.name)).toContain("PostgreSQL");
    expect(parsed.projects.length).toBeGreaterThanOrEqual(1);
    expect(parsed.internships.length).toBeGreaterThanOrEqual(1);
    expect(parsed.certifications.length).toBeGreaterThanOrEqual(1);
  });

  it("rejects non-resume documents such as lab files and reports", () => {
    const labFileText = `
      JECRC UNIVERSITY
      WEB DEVELOPMENT USING AI LAB FILE
      VII Semester
      Student Name: ________________
      Roll Number: _________________
      Instructor Name: _____________
      Instructions for Preparing the Lab File
      Experiment 1: Responsive Personal Portfolio Website
      Technology Used: HTML5, CSS3, JS, Bootstrap, React, Algorithms
    `;
    const parsedLab = parseResumeText(labFileText, skillsList);
    expect(parsedLab.isScanned).toBe(false);
    expect(parsedLab.isValidResume).toBe(false);
    expect(parsedLab.rejectionReason).toMatch(/does not appear to be a resume/i);
    expect(parsedLab.skills).toHaveLength(0);

    const reportText = `
      MAJOR PROJECT REPORT
      Table of Contents
      Chapter 1: Introduction
      This system uses Next.js, TypeScript, PostgreSQL, and Docker.
    `;
    const parsedReport = parseResumeText(reportText, skillsList);
    expect(parsedReport.isValidResume).toBe(false);
    expect(parsedReport.skills).toHaveLength(0);
  });

  it("accepts resumes with Career Objective and Internship sections", () => {
    const resumeText = `
      Career Objective
      Aspiring software engineer seeking an internship in full-stack development.
      Internship
      Web Developer Intern — Built REST APIs with Node.js and PostgreSQL.
    `;
    const parsed = parseResumeText(resumeText, skillsList);
    expect(parsed.isValidResume).toBe(true);
    expect(parsed.sections.Summary).toBeDefined();
    expect(parsed.sections.Experience).toBeDefined();
  });
});
