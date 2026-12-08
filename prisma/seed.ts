import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, type ExperienceType } from "@prisma/client";

if (!process.env.DATABASE_URL && fs.existsSync(path.join(process.cwd(), ".env"))) {
  process.loadEnvFile(path.join(process.cwd(), ".env"));
}

const prisma = new PrismaClient();

interface RawSkill {
  name: string;
  category: string;
  aliases: string[];
}

interface BankQuestion {
  id: string;
  skill: string;
  difficulty: "BASIC" | "INTERMEDIATE";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface SampleExperienceSeed {
  id: string;
  type: ExperienceType;
  title: string;
  organisation: string | null;
  startDate: Date;
  endDate: Date | null;
  description: string;
  contribution: string;
  outcome: string | null;
  skills: string[];
  evidenceLinks: Array<{ label: string; url: string }>;
}

async function seedSkills() {
  const skillsPath = path.join(process.cwd(), "data", "skills.json");
  const raw = fs.readFileSync(skillsPath, "utf8");
  const skills: RawSkill[] = JSON.parse(raw);

  await prisma.skill.createMany({
    data: skills.map((item) => ({
      name: item.name,
      category: item.category,
    })),
    skipDuplicates: true,
  });

  console.log(`Seeded ${skills.length} skills (duplicates skipped).`);
}

async function seedDemoUserAndData() {
  const demoEmail = "demo@prepulse.dev";
  const passwordHash = await bcrypt.hash("Demo@1234", 12);

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      name: "Aarav Sharma",
      college: "National Institute of Technology",
      degree: "B.Tech",
      branch: "Computer Science",
      gradYear: 2026,
    },
    create: {
      name: "Aarav Sharma",
      email: demoEmail,
      passwordHash,
      college: "National Institute of Technology",
      degree: "B.Tech",
      branch: "Computer Science",
      gradYear: 2026,
    },
  });

  const allSkills = await prisma.skill.findMany();
  const skillByName = new Map(allSkills.map((s) => [s.name.toLowerCase(), s.id]));

  const samples: SampleExperienceSeed[] = [
    {
      id: "seed-exp-1",
      type: "PROJECT",
      title: "Campus Queue & Lab Slot Booking System",
      organisation: "Department of CSE",
      startDate: new Date("2026-01-10"),
      endDate: new Date("2026-04-15"),
      description:
        "Web application allowing students to reserve hardware lab slots and track live queue wait times.",
      contribution:
        "I designed the PostgreSQL schema in Prisma, built the Next.js API routes for conflict-free slot booking, and added server-side Zod validation.",
      outcome: "Adopted by 180+ students during spring lab evaluations.",
      skills: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Tailwind CSS"],
      evidenceLinks: [
        { label: "GitHub Repository", url: "https://github.com/example/campus-queue" },
        { label: "Live Demo", url: "https://campus-queue-demo.vercel.app" },
      ],
    },
    {
      id: "seed-exp-2",
      type: "INTERNSHIP",
      title: "Backend Engineering Intern",
      organisation: "FinEdge Analytics",
      startDate: new Date("2025-05-15"),
      endDate: new Date("2025-07-25"),
      description:
        "Worked with the data platform team to optimize reporting endpoints and automate CSV ingestion.",
      contribution:
        "I refactored slow SQL queries with composite indexes, implemented FastAPI pagination endpoints, and wrote Pytest integration suites.",
      outcome: "Reduced p95 API latency on the reporting dashboard from 1.8s to 320ms.",
      skills: ["Python", "FastAPI", "PostgreSQL", "Pytest", "Docker"],
      evidenceLinks: [
        { label: "Internship Summary Notes", url: "https://github.com/example/finedge-notes" },
      ],
    },
    {
      id: "seed-exp-3",
      type: "HACKATHON",
      title: "SmartGrid Energy Forecaster (HackNIT)",
      organisation: "HackNIT 2025",
      startDate: new Date("2025-10-18"),
      endDate: new Date("2025-10-20"),
      description:
        "36-hour hackathon prototype predicting hostel electricity peak loads from historical meter readings.",
      contribution:
        "I cleaned the hourly time-series dataset in Pandas, trained a baseline Scikit-learn gradient boosting model, and exposed predictions via Flask.",
      outcome: "Placed Top 5 out of 64 participating teams.",
      skills: ["Python", "Pandas", "Scikit-learn", "Flask"],
      evidenceLinks: [
        { label: "Hackathon Repo", url: "https://github.com/example/smartgrid-hacknit" },
        { label: "Pitch Video", url: "https://youtu.be/example-smartgrid" },
      ],
    },
    {
      id: "seed-exp-4",
      type: "CERTIFICATION",
      title: "AWS Certified Cloud Practitioner Prep",
      organisation: "Amazon Web Services",
      startDate: new Date("2025-08-01"),
      endDate: new Date("2025-09-10"),
      description:
        "Completed hands-on cloud labs covering IAM, S3 bucket policies, EC2 security groups, and RDS.",
      contribution:
        "I configured least-privilege IAM roles, deployed a sample static site to S3, and documented architecture tradeoffs in my study notes.",
      outcome: "Passed practice assessments with 88% average score.",
      skills: ["AWS", "AWS S3", "AWS EC2", "IAM"],
      evidenceLinks: [
        { label: "Credential Verification", url: "https://aws.amazon.com/verification" },
      ],
    },
    {
      id: "seed-exp-5",
      type: "EXTRACURRICULAR",
      title: "Web Development Lead — Coding Club",
      organisation: "NIT Tech Society",
      startDate: new Date("2025-02-01"),
      endDate: null,
      description:
        "Led weekly peer workshops on Git workflows, React fundamentals, and REST API debugging for first-year students.",
      contribution:
        "I authored four hands-on workshop repositories, reviewed 40+ student pull requests, and mentored three project teams.",
      outcome: "Over 90 freshmen completed their first open-source PR.",
      skills: ["Git", "GitHub", "React", "REST APIs", "Mentoring"],
      evidenceLinks: [
        { label: "Workshop Curriculum", url: "https://github.com/example/nit-web-workshops" },
      ],
    },
  ];

  const userSkillIds = new Set<string>();

  for (const sample of samples) {
    const matchedSkillIds = sample.skills
      .map((name) => skillByName.get(name.toLowerCase()))
      .filter((id): id is string => Boolean(id));

    for (const id of matchedSkillIds) {
      userSkillIds.add(id);
    }

    await prisma.experience.upsert({
      where: { id: sample.id },
      update: {
        userId: demoUser.id,
        type: sample.type,
        title: sample.title,
        organisation: sample.organisation,
        startDate: sample.startDate,
        endDate: sample.endDate,
        description: sample.description,
        contribution: sample.contribution,
        outcome: sample.outcome,
        experienceSkills: {
          deleteMany: {},
          create: matchedSkillIds.map((skillId) => ({ skillId })),
        },
        evidence: {
          deleteMany: {},
          create: sample.evidenceLinks.map((link) => ({
            kind: "LINK",
            label: link.label,
            url: link.url,
          })),
        },
      },
      create: {
        id: sample.id,
        userId: demoUser.id,
        type: sample.type,
        title: sample.title,
        organisation: sample.organisation,
        startDate: sample.startDate,
        endDate: sample.endDate,
        description: sample.description,
        contribution: sample.contribution,
        outcome: sample.outcome,
        experienceSkills: {
          create: matchedSkillIds.map((skillId) => ({ skillId })),
        },
        evidence: {
          create: sample.evidenceLinks.map((link) => ({
            kind: "LINK",
            label: link.label,
            url: link.url,
          })),
        },
      },
    });
  }

  // Also ensure extra resume skills exist on UserSkill
  const resumeSkillNames = [
    "Python",
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "PostgreSQL",
    "Docker",
    "Git",
    "SQL",
    "Flask",
    "Pandas",
    "REST APIs",
    "Linux",
  ];
  for (const name of resumeSkillNames) {
    const id = skillByName.get(name.toLowerCase());
    if (id) userSkillIds.add(id);
  }

  if (userSkillIds.size > 0) {
    await prisma.userSkill.createMany({
      data: Array.from(userSkillIds).map((skillId) => ({
        userId: demoUser.id,
        skillId,
        source: "RESUME",
      })),
      skipDuplicates: true,
    });
  }

  // Seed confirmed Resume + Claims (including one unmatched project claim for demo)
  const resumeClaimsData = [
    ...resumeSkillNames.map((name) => ({
      claimType: "SKILL" as const,
      text: JSON.stringify({
        title: name,
        description: "Technical Skills",
        techSkills: [],
        section: "Skills",
        count: 2,
      }),
      skillId: skillByName.get(name.toLowerCase()) ?? null,
    })),
    {
      claimType: "PROJECT" as const,
      text: JSON.stringify({
        title: "Campus Queue & Lab Slot Booking System",
        description: "Built conflict-free lab slot reservation APIs with Next.js and Prisma ORM.",
        techSkills: ["Next.js", "TypeScript", "PostgreSQL"],
      }),
      skillId: null,
    },
    {
      claimType: "PROJECT" as const,
      text: JSON.stringify({
        title: "Realtime Markdown Notes Sync",
        description: "Collaborative browser notes editor with offline sync and conflict resolution.",
        techSkills: ["React", "Node.js", "WebSockets"],
      }),
      skillId: null,
    },
    {
      claimType: "INTERNSHIP" as const,
      text: JSON.stringify({
        title: "Backend Engineering Intern - FinEdge Analytics",
        description: "Refactored FastAPI reporting endpoints and containerized services with Docker.",
        techSkills: ["Python", "Docker", "PostgreSQL"],
      }),
      skillId: null,
    },
  ];

  await prisma.resume.upsert({
    where: { id: "seed-resume-1" },
    update: {
      userId: demoUser.id,
      fileUrl: "sample/sample-resume.pdf",
      rawText: "[REDACTED_EMAIL] | [REDACTED_PHONE]\nTECHNICAL SKILLS: Python, TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, Git, SQL, Flask, Pandas, REST APIs, Linux",
      status: "CONFIRMED",
      claims: {
        deleteMany: {},
        create: resumeClaimsData,
      },
    },
    create: {
      id: "seed-resume-1",
      userId: demoUser.id,
      fileUrl: "sample/sample-resume.pdf",
      rawText: "[REDACTED_EMAIL] | [REDACTED_PHONE]\nTECHNICAL SKILLS: Python, TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, Git, SQL, Flask, Pandas, REST APIs, Linux",
      status: "CONFIRMED",
      claims: {
        create: resumeClaimsData,
      },
    },
  });

  // Seed 2 quiz attempts of different quality for /gaps & /dashboard demo
  const questionsPath = path.join(process.cwd(), "data", "questions.json");
  const bank: BankQuestion[] = JSON.parse(fs.readFileSync(questionsPath, "utf8"));
  const pickQuestions = (skills: string[], countPerSkill: number) =>
    skills.flatMap((sk) =>
      bank.filter((q) => q.skill === sk).slice(0, countPerSkill)
    );

  // Attempt 1 (4 days ago, 50% score — 3/6 correct)
  const quiz1Questions = pickQuestions(["Python", "React", "Docker"], 2);
  const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);

  await prisma.quiz.deleteMany({
    where: { id: { in: ["seed-quiz-1", "seed-quiz-2"] } },
  });

  const q1 = await prisma.quiz.create({
    data: {
      id: "seed-quiz-1",
      userId: demoUser.id,
      scopeType: "RESUME",
      difficulty: "MIXED",
      createdAt: fourDaysAgo,
      questions: {
        create: quiz1Questions.map((item) => ({
          format: "MCQ",
          prompt: item.prompt,
          optionsJson: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
          skillId: skillByName.get(item.skill.toLowerCase()) ?? null,
        })),
      },
    },
    include: { questions: { orderBy: { id: "asc" } } },
  });

  await prisma.attempt.create({
    data: {
      quizId: q1.id,
      startedAt: fourDaysAgo,
      finishedAt: fourDaysAgo,
      score: 50,
      answers: {
        create: q1.questions.map((ques, idx) => {
          const isCorrect = idx % 2 === 0;
          const wrongIdx = ((ques.correctIndex ?? 0) + 1) % 4;
          return {
            questionId: ques.id,
            response: String(isCorrect ? ques.correctIndex : wrongIdx),
            isCorrect,
          };
        }),
      },
    },
  });

  // Attempt 2 (today, 83.3% score — 5/6 correct, Docker still missed once)
  const quiz2Questions = pickQuestions(["Python", "React", "Docker"], 2);
  const now = new Date();

  const q2 = await prisma.quiz.create({
    data: {
      id: "seed-quiz-2",
      userId: demoUser.id,
      scopeType: "RESUME",
      difficulty: "MIXED",
      createdAt: now,
      questions: {
        create: quiz2Questions.map((item) => ({
          format: "MCQ",
          prompt: item.prompt,
          optionsJson: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
          skillId: skillByName.get(item.skill.toLowerCase()) ?? null,
        })),
      },
    },
    include: { questions: { orderBy: { id: "asc" } } },
  });

  await prisma.attempt.create({
    data: {
      quizId: q2.id,
      startedAt: now,
      finishedAt: now,
      score: 83.3,
      answers: {
        create: q2.questions.map((ques, idx) => {
          const isCorrect = idx !== 5; // miss last Docker question
          const wrongIdx = ((ques.correctIndex ?? 0) + 1) % 4;
          return {
            questionId: ques.id,
            response: String(isCorrect ? ques.correctIndex : wrongIdx),
            isCorrect,
          };
        }),
      },
    },
  });

  console.log(
    `Seeded demo user (${demoEmail}), ${samples.length} experiences, 1 confirmed resume, and 2 quiz attempts.`
  );
}

async function verifyQuestionBank() {
  const questionsPath = path.join(process.cwd(), "data", "questions.json");
  const raw = fs.readFileSync(questionsPath, "utf8");
  const questions = JSON.parse(raw) as Array<{ skill: string }>;
  const skillCount = new Set(questions.map((q) => q.skill)).size;
  console.log(`Verified question bank: ${questions.length} questions across ${skillCount} skills.`);
}

async function main() {
  await seedSkills();
  await seedDemoUserAndData();
  await verifyQuestionBank();
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
