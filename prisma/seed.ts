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

async function seedDemoUserAndExperiences() {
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

  if (userSkillIds.size > 0) {
    await prisma.userSkill.createMany({
      data: Array.from(userSkillIds).map((skillId) => ({
        userId: demoUser.id,
        skillId,
        source: "MANUAL",
      })),
      skipDuplicates: true,
    });
  }

  console.log(`Seeded demo user (${demoEmail}) and ${samples.length} sample experiences.`);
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
  await seedDemoUserAndExperiences();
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
