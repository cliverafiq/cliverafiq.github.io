import type { Project } from './types';

/** The ten projects, in page order. */
export const projects: Project[] = [
  {
    slug: 'world-salon', name: 'World Salon',
    role: 'Backend developer intern, New York', dates: 'May to Aug 2026',
    text: 'I fixed two failures that were blocking production and built read and unread tracking for everyone who gets a notification. My test harness caught alerts reported as sent while they were still in flight.',
    tech: ['Python', 'FastAPI', 'AWS Lambda', 'SQS', 'DynamoDB'], links: [],
  },
  {
    slug: 'bfi-finance', name: 'BFI Finance',
    role: 'Backend intern, Jakarta', dates: 'Dec 2025 to Jan 2026',
    text: 'Photos and videos that customers sent over WhatsApp used to vanish after two weeks. The Go service I built keeps them for good, inside the loan workflow 6,000 loan officers use every day.',
    tech: ['Go', 'NATS', 'Docker', 'Kubernetes'], links: [],
  },
  {
    slug: 'physioactive', name: 'PhysioActive',
    role: 'Full-stack intern, Jakarta', dates: 'Jul 2024 to Jan 2025',
    text: 'My pipelines had an LLM sort 10,000+ customer messages by sentiment, with same-day results for the CEO. After my dashboard launched, response time to test messages fell 77%.',
    tech: ['Python', 'BigQuery', 'Flask'], links: [],
  },
  {
    slug: 'seds-rocketry', name: 'SEDS Rocketry',
    role: 'Firmware engineer, ASU', dates: 'Aug 2026 to now',
    text: 'I build GOOBER Connect, the phone app our team uses at the launch site. It finds our flight computer over Bluetooth, shows its telemetry, runs the pre-flight checklist and sends it commands.',
    tech: ['Kotlin Multiplatform', 'Bluetooth LE'],
    links: [{ label: 'Code', href: 'https://github.com/SEDS-RD-ASU/ascent-app' }],
  },
  {
    slug: 'slackdb', name: 'SlackDB',
    role: 'VillageHacks at ASU', dates: 'Apr 2026', award: 'AutoDB track winner',
    text: 'Ask a database questions in Slack, in plain English. I designed the guardrails that keep AI-\u2060written SQL from wrecking production, and shipped the backend.',
    tech: ['Python', 'FastAPI', 'Slack Bolt', 'PostgreSQL', 'Docker'],
    links: [{ label: 'Code', href: 'https://github.com/AayushP123/slackdb' }, { label: 'Demo', href: 'https://slackdb.vercel.app/' }],
  },
  {
    slug: 'drift', name: 'Drift',
    role: 'StarkHacks at Purdue', dates: 'Apr 2026',
    text: 'A focus tracker that reads how you type, where you look and how loud the room is. I wrote its ESP32 firmware in C++ and its two-way link to the browser, and learned both during the 48-\u2060hour event.',
    tech: ['C++', 'ESP32', 'WebSerial', 'React'],
    links: [{ label: 'Code', href: 'https://github.com/cliverafiq/Drift' }],
  },
  {
    slug: 'assistive-wearable', name: 'Assistive wearable',
    role: 'Designed and built at ASU', dates: 'Aug to Nov 2025',
    text: 'A low-cost alternative to a smartwatch for people with visual impairments. It speaks the time, the temperature and the direction you’re facing, and you work it with two buttons you can find by touch.',
    tech: ['Raspberry Pi'], links: [],
  },
  {
    slug: 'mri-denoising', name: 'MRI denoising',
    role: 'Research', dates: 'Aug to Dec 2025',
    text: 'I adapted a neural network, FFDNet, to clean the noise out of about 3,000 MRI slices. Mean squared error fell from about 851 to 81.',
    tech: ['Python', 'PyTorch'],
    links: [{ label: 'Code', href: 'https://github.com/cliverafiq/mri-tumor-segmentation' }],
  },
  {
    slug: 'postman', name: 'Routing research',
    role: 'k-Chinese Postman problem', dates: 'Dec 2023 to Nov 2024',
    text: 'A few road inspectors have to cover every street and still get home. I compared genetic algorithms with simulated annealing for splitting up the work, and cut route cost by up to 22% against baseline heuristics.',
    tech: ['Python', 'NumPy', 'SciPy'],
    links: [{ label: 'Code', href: 'https://github.com/cliverafiq/postman' }],
  },
  {
    slug: 'techtrek', name: 'TechTrek Indonesia',
    role: 'Co-founder, Jakarta', dates: 'Aug 2023 to Feb 2025',
    text: 'A STEM education nonprofit I co-founded in Jakarta. We ran Python and VEX Robotics workshops for 30 local students.',
    tech: ['Python', 'VEX Robotics'], links: [],
  },
];
