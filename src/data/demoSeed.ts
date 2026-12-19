import { format, subDays } from 'date-fns';
import type { ArchiveEntry, Collection, JournalEntry } from '@/types/archive';

function daysAgo(days: number): string {
  return format(subDays(new Date(), days), 'yyyy-MM-dd');
}

function isoDaysAgo(days: number, hour = 19): string {
  const d = subDays(new Date(), days);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
}

export function createDemoEntries(): ArchiveEntry[] {
  return [
    {
      id: 'demo-cert-cisco',
      title: 'Networking Basics (Demo Sample)',
      category: 'certification',
      status: 'completed',
      platform: 'Cisco Networking Academy',
      issuer: 'Cisco',
      skills: ['IPv4/IPv6', 'Ethernet', 'OSI Model', 'Routing Basics'],
      completionDate: daysAgo(28),
      description:
        'Demo record illustrating how professional certifications are archived. Replace with your own completed credentials.',
      notes:
        'Demo placeholder — no real credential ID or verification URL is stored here. Edit this entry or clear demo data in Settings.',
      tags: ['demo', 'networking', 'fundamentals'],
      isDemo: true,
      createdAt: isoDaysAgo(28),
      updatedAt: isoDaysAgo(28),
    },
    {
      id: 'demo-cert-aws',
      title: 'Cloud Foundations Badge (Demo Sample)',
      category: 'certification',
      status: 'in_progress',
      platform: 'AWS Skill Builder',
      issuer: 'AWS',
      skills: ['IAM', 'EC2', 'S3', 'VPC'],
      startDate: daysAgo(12),
      description:
        'Demo record showing an in-progress cloud learning credential. Track issuers, skills, and local certificate files.',
      notes:
        'Demo placeholder — attach your own certificate PDF or image once completed.',
      tags: ['demo', 'cloud', 'aws'],
      isDemo: true,
      createdAt: isoDaysAgo(12),
      updatedAt: isoDaysAgo(4),
    },
    {
      id: 'demo-course-kaggle',
      title: 'Intro to Machine Learning (Demo Sample)',
      category: 'course',
      status: 'completed',
      platform: 'Kaggle',
      issuer: 'Kaggle',
      skills: ['Decision Trees', 'Random Forests', 'Model Validation'],
      startDate: daysAgo(45),
      completionDate: daysAgo(34),
      description:
        'Demo entry for a short hands-on technical course with notebooks and practical exercises.',
      notes:
        'Short, focused pacing made it easy to finish across a single weekend.',
      tags: ['demo', 'ml', 'python'],
      isDemo: true,
      createdAt: isoDaysAgo(45),
      updatedAt: isoDaysAgo(34),
    },
    {
      id: 'demo-course-servicenow',
      title: 'Platform Fundamentals Walkthrough (Demo Sample)',
      category: 'course',
      status: 'in_progress',
      platform: 'ServiceNow Learning',
      issuer: 'ServiceNow',
      skills: ['CMDB', 'Workflows', 'Service Catalog'],
      startDate: daysAgo(7),
      description:
        'Demo course entry currently in progress so it appears inside Continue Exploring.',
      notes: 'Revisit the flow designer lab and record key takeaways.',
      tags: ['demo', 'servicenow', 'enterprise'],
      isDemo: true,
      createdAt: isoDaysAgo(7),
      updatedAt: isoDaysAgo(2),
    },
    {
      id: 'demo-tech-sqlite',
      title: 'Local-First Storage with IndexedDB & Dexie',
      category: 'technical_exploration',
      status: 'completed',
      platform: 'Browser APIs',
      startDate: daysAgo(10),
      completionDate: daysAgo(5),
      description:
        'Exploring how offline-first web applications store, query, and export structured archives privately on-device.',
      notes:
        'Schema versioning in Dexie feels much calmer than managing raw IndexedDB transactions by hand.',
      tags: ['demo', 'local-first', 'web'],
      isDemo: true,
      createdAt: isoDaysAgo(10),
      updatedAt: isoDaysAgo(5),
    },
    {
      id: 'demo-movie-arrival',
      title: 'Arrival',
      category: 'movie',
      status: 'completed',
      platform: 'Cinema / Home',
      genre: 'Sci-Fi Drama',
      releaseYear: 2016,
      rating: 5,
      completionDate: daysAgo(18),
      description:
        'Demo film record demonstrating poster cards, ratings, and personal reflections in the Watchlist.',
      notes:
        'Quiet pacing, remarkable sound design, and a deeply human take on language and memory.',
      tags: ['demo', 'sci-fi', 'rewatch'],
      isDemo: true,
      createdAt: isoDaysAgo(18),
      updatedAt: isoDaysAgo(18),
    },
    {
      id: 'demo-series-severance',
      title: 'Severance',
      category: 'web_series',
      status: 'in_progress',
      platform: 'Streaming',
      genre: 'Psychological Thriller',
      releaseYear: 2022,
      rating: 5,
      startDate: daysAgo(9),
      description:
        'Demo series entry marked as Watching so you can see how in-progress media surfaces on the overview.',
      notes: 'Minimalist office architecture and eerie visual framing stand out immediately.',
      tags: ['demo', 'series', 'mystery'],
      isDemo: true,
      createdAt: isoDaysAgo(9),
      updatedAt: isoDaysAgo(3),
    },
    {
      id: 'demo-doc-free-solo',
      title: 'Free Solo',
      category: 'documentary',
      status: 'planned',
      platform: 'Watchlist',
      genre: 'Documentary',
      releaseYear: 2018,
      description:
        'Demo documentary queued under Want to Watch.',
      notes: 'Saved for a quiet Sunday evening.',
      tags: ['demo', 'documentary', 'climbing'],
      isDemo: true,
      createdAt: isoDaysAgo(6),
      updatedAt: isoDaysAgo(6),
    },
    {
      id: 'demo-book-design',
      title: 'The Design of Everyday Things',
      category: 'book',
      status: 'in_progress',
      platform: 'Print',
      startDate: daysAgo(21),
      description:
        'Demo book entry highlighting how reading notes sit seamlessly beside media and technical learning.',
      notes: 'Chapters on affordances and signifiers directly shape how calm software feels.',
      tags: ['demo', 'design', 'reading'],
      isDemo: true,
      createdAt: isoDaysAgo(21),
      updatedAt: isoDaysAgo(4),
    },
    {
      id: 'demo-activity-walk',
      title: 'Evening Walk & Offline Reading',
      category: 'personal_activity',
      status: 'planned',
      startDate: daysAgo(-1),
      description:
        'A simple planned personal activity — Curio is equally suited to everyday life moments.',
      notes: 'Leave the phone on airplane mode and bring a paperback.',
      tags: ['demo', 'offline', 'habit'],
      isDemo: true,
      createdAt: isoDaysAgo(1),
      updatedAt: isoDaysAgo(1),
    },
  ];
}

export function createDemoJournalEntries(): JournalEntry[] {
  return [
    {
      id: 'demo-journal-1',
      date: daysAgo(0),
      title: 'Quiet setup day (Demo)',
      didToday: 'Started organizing learning links, book notes, and films worth remembering into one private archive.',
      explored: 'Looked at how warm serif typography and calm spacing change the feeling of personal software.',
      learned: 'Capturing a thought in under 15 seconds matters far more than filling out every metadata field.',
      tomorrow: 'Clear out the demo items and log my first real certification and film.',
      thoughts: 'A personal museum should feel unhurried — something you enjoy returning to on a quiet evening.',
      mood: 'Focused',
      tags: ['demo', 'archive', 'reflection'],
      isDemo: true,
      createdAt: isoDaysAgo(0, 10),
      updatedAt: isoDaysAgo(0, 10),
    },
    {
      id: 'demo-journal-2',
      date: daysAgo(3),
      title: 'Notes on local-first tools (Demo)',
      didToday: 'Tested exporting and backing up browser-stored records as plain JSON.',
      explored: 'IndexedDB storage quotas and service worker caching strategies for offline reading.',
      learned: 'Owning plain, portable data files removes the anxiety of losing years of notes to a closed platform.',
      tomorrow: 'Read two more chapters on human-centered interface design.',
      mood: 'Curious',
      tags: ['demo', 'local-first', 'learning'],
      isDemo: true,
      createdAt: isoDaysAgo(3, 21),
      updatedAt: isoDaysAgo(3, 21),
    },
    {
      id: 'demo-journal-3',
      date: daysAgo(8),
      title: 'Film night & unhurried pacing (Demo)',
      didToday: 'Took a break from technical reading and rewatched a favorite science-fiction film.',
      thoughts: 'Good films linger longer when you jot down three honest sentences right after the credits roll.',
      mood: 'Reflective',
      tags: ['demo', 'cinema', 'evening'],
      isDemo: true,
      createdAt: isoDaysAgo(8, 22),
      updatedAt: isoDaysAgo(8, 22),
    },
  ];
}

export function createDemoCollections(): Collection[] {
  return [
    {
      id: 'demo-col-learning',
      name: '2026 Learning Archive',
      description: 'Demo collection gathering courses, certifications, and hands-on technical study.',
      entryIds: ['demo-cert-cisco', 'demo-cert-aws', 'demo-course-kaggle', 'demo-course-servicenow'],
      accent: 'olive',
      isDemo: true,
      createdAt: isoDaysAgo(20),
      updatedAt: isoDaysAgo(2),
    },
    {
      id: 'demo-col-films',
      name: 'Films Worth Remembering',
      description: 'Demo shelf for films, series, and documentaries that stay with you.',
      entryIds: ['demo-movie-arrival', 'demo-series-severance', 'demo-doc-free-solo'],
      accent: 'slate',
      isDemo: true,
      createdAt: isoDaysAgo(15),
      updatedAt: isoDaysAgo(6),
    },
    {
      id: 'demo-col-experiments',
      name: 'Technical Experiments',
      description: 'Demo shelf for small explorations, browser APIs, and reading notes.',
      entryIds: ['demo-tech-sqlite', 'demo-book-design'],
      accent: 'warm',
      isDemo: true,
      createdAt: isoDaysAgo(9),
      updatedAt: isoDaysAgo(4),
    },
  ];
}
