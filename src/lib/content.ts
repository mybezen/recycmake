export type Language = "id" | "en";
export type Material = {
  id: string;
  name: string;
  quantity: number;
  confidence: number;
};
export type CommunityPost = {
  id: string;
  title: string;
  caption: string;
  category: string;
  difficulty: "Mudah" | "Sedang" | "Sulit";
  author: string;
  owner: boolean;
  imageUrl: string;
  createdAt: string;
};
export type Idea = {
  id: string;
  outputLanguage?: Language;
  title: Record<Language, string>;
  description: Record<Language, string>;
  category: string;
  difficulty: "Mudah" | "Sedang" | "Sulit";
  minutes: number;
  cost: number;
  costAssumptions?: string;
  materials: Record<Language, string[]>;
  tools: Record<Language, string[]>;
  steps: Record<Language, string[]>;
  dimensions?: string;
  safetyNotes?: Record<Language, string[]>;
  reused: number;
  co2: number;
  co2Assumptions?: string;
};

export const copy = {
  id: {
    nav: {
      home: "Beranda",
      workspace: "AI Workspace",
      projects: "Proyek Saya",
      community: "Komunitas",
    },
    language: "Bahasa",
    getStarted: "Mulai berkarya",
    startTitle: "Barang bekasmu punya cerita baru.",
    startText:
      "Foto bahan yang ada. Temukan ide upcycling yang bisa kamu buat sendiri.",
    examples: "Ide dari bahan sehari-hari",
    how: "Dari barang bekas jadi karya baru",
    stepNames: ["Foto bahan", "Periksa hasil", "Pilih ide", "Mulai membuat"],
    workspaceTitle: "AI Workspace",
    workspaceIntro:
      "Mulai dengan memotret atau memilih foto barang yang ingin kamu gunakan.",
    upload: "Unggah bahan",
    result: "Periksa material",
    preferences: "Atur preferensi",
    ideas: "Pilih ide",
    takePhoto: "Buka kamera",
    gallery: "Pilih dari galeri",
    maxPhotos: "Hingga 3 foto · JPG, PNG, WebP · maks. 5 MB per foto",
    analyze: "Analisis material",
    analyzing: "Menganalisis foto…",
    detected: "Material yang terdeteksi",
    confidence: "keyakinan",
    remove: "Hapus",
    continue: "Lanjut",
    budget: "Budget maksimal",
    goal: "Mau membuat apa?",
    goalPlaceholder: "Contoh: pot tanaman dari botol plastik",
    goalMode: "Cara memilih ide",
    writeGoal: "Tulis sendiri",
    recommendGoal: "Bantu pilih dengan AI",
    recommendHelp:
      "AI akan memilih ide berdasarkan bahan, budget, dan tingkat pengalamanmu.",
    recommendAction: "Minta rekomendasi AI",
    recommendInstruction:
      "Pilihkan ide terbaik berdasarkan bahan yang tersedia",
    generatingRecommendation: "Mencari rekomendasi…",
    difficulty: "Tingkat kesulitan",
    experience: "Pengalaman membuat",
    generate: "Cari ide yang cocok",
    generating: "Mencari ide…",
    combination: "Gabungan bahan",
    chooseIdea: "Pakai ide ini",
    emptyPhotos: "Pilih minimal satu foto dulu.",
    photoError: "Gunakan JPG, PNG atau WebP, maksimal 5 MB per foto.",
    cameraError:
      "Kamera tidak tersedia. Izinkan akses kamera atau pilih foto dari galeri.",
    blueprint: "Blueprint proyek",
    blueprintImage: "Visual blueprint dari AI",
    blueprintImageCreate: "Buat ilustrasi blueprint",
    blueprintImageAgain: "Buat ulang ilustrasi",
    blueprintImageLoading: "AI sedang menggambar blueprint…",
    blueprintImageFailed:
      "Panduan proyek sudah dibuat, tetapi ilustrasi AI gagal. Coba buat gambarnya lagi.",
    creatingBlueprint: "Menyusun blueprint…",
    materials: "Bahan",
    tools: "Alat",
    steps: "Langkah membuat",
    safety: "Catatan keselamatan",
    safetyText:
      "Panduan awal saja. Periksa bahan dan alat sebelum digunakan. Gunakan pelindung saat memotong.",
    dimensions: "Ukuran",
    impact: "Perkiraan dampak lingkungan",
    reused: "barang digunakan ulang",
    co2: "kg CO₂e dihindari",
    estimate: "Perkiraan biaya",
    assumptions: "Estimasi, bukan harga pasar. Bisa berbeda menurut lokasi.",
    addStep: "Tambah langkah",
    addMaterial: "Tambah bahan",
    saveProject: "Simpan proyek",
    exportPdf: "Ekspor PDF",
    projectsTitle: "Proyek Saya",
    tracker: "Progres proyek",
    note: "Catatan pribadi",
    markDone: "Tandai selesai",
    done: "Selesai",
    share: "Bagikan hasil",
    delete: "Hapus",
    noProjects: "Belum ada proyek. Simpan blueprint untuk memulai.",
    communityTitle: "Karya komunitas",
    search: "Cari karya",
    category: "Kategori",
    all: "Semua",
    difficultyFilter: "Kesulitan",
    noPosts: "Belum ada karya yang cocok.",
    toastSaved: "Proyek tersimpan di perangkat ini.",
    toastPdf: "Membuka dialog cetak untuk menyimpan sebagai PDF.",
    demo: "Foto dan proyek disimpan lokal untuk demo ini. AI memakai Gemini dan Upstash dari .env.local.",
    aiNotConfigured: "Isi GEMINI_API_KEY di .env.local untuk memakai fitur AI.",
    rateLimited: "Batas permintaan AI tercapai. Coba lagi nanti.",
    serviceNotConfigured:
      "Isi kredensial Upstash Redis di .env.local untuk membatasi permintaan AI.",
    aiFailed: "AI gagal memproses permintaan. Coba lagi.",
    validationError: "Periksa kembali foto dan isianmu.",
  },
  en: {
    nav: {
      home: "Home",
      workspace: "AI Workspace",
      projects: "My Projects",
      community: "Community",
    },
    language: "Language",
    getStarted: "Start creating",
    startTitle: "Give your old stuff a new story.",
    startText:
      "Photograph what you have. Find an upcycling idea you can make yourself.",
    examples: "Ideas from everyday materials",
    how: "Turn used items into something new",
    stepNames: [
      "Photograph",
      "Review results",
      "Choose an idea",
      "Start making",
    ],
    workspaceTitle: "AI Workspace",
    workspaceIntro:
      "Take a photo or choose images of the items you want to reuse.",
    upload: "Add materials",
    result: "Review materials",
    preferences: "Set preferences",
    ideas: "Choose an idea",
    takePhoto: "Open camera",
    gallery: "Choose photos",
    maxPhotos: "Up to 3 photos · JPG, PNG, WebP · 5 MB max each",
    analyze: "Analyze materials",
    analyzing: "Analyzing photos…",
    detected: "Detected materials",
    confidence: "confidence",
    remove: "Remove",
    continue: "Continue",
    budget: "Maximum budget",
    goal: "What would you like to make?",
    goalPlaceholder: "For example: a planter made from a plastic bottle",
    goalMode: "How would you like to choose an idea?",
    writeGoal: "I have an idea",
    recommendGoal: "Ask AI to suggest",
    recommendHelp:
      "AI will suggest ideas based on your materials, budget, and experience.",
    recommendAction: "Ask AI for recommendations",
    recommendInstruction:
      "Recommend the best idea based on the available materials",
    generatingRecommendation: "Finding recommendations…",
    difficulty: "Difficulty",
    experience: "Making experience",
    generate: "Find matching ideas",
    generating: "Finding ideas…",
    combination: "Material combination",
    chooseIdea: "Use this idea",
    emptyPhotos: "Choose at least one photo first.",
    photoError: "Use JPG, PNG or WebP, up to 5 MB per photo.",
    cameraError:
      "Camera unavailable. Allow camera access or choose photos from your gallery.",
    blueprint: "Project blueprint",
    blueprintImage: "AI blueprint visual",
    blueprintImageCreate: "Generate blueprint illustration",
    blueprintImageAgain: "Regenerate illustration",
    blueprintImageLoading: "AI is drawing your blueprint…",
    blueprintImageFailed:
      "Your project guide is ready, but the AI illustration failed. Try generating it again.",
    creatingBlueprint: "Creating blueprint…",
    materials: "Materials",
    tools: "Tools",
    steps: "Steps",
    safety: "Safety notes",
    safetyText:
      "This is a starting guide. Check materials and tools before use. Wear protection when cutting.",
    dimensions: "Dimensions",
    impact: "Estimated environmental impact",
    reused: "items reused",
    co2: "kg CO₂e avoided",
    estimate: "Estimated cost",
    assumptions: "Estimate, not a market price. May vary by location.",
    addStep: "Add step",
    addMaterial: "Add material",
    saveProject: "Save project",
    exportPdf: "Export PDF",
    projectsTitle: "My Projects",
    tracker: "Project progress",
    note: "Personal notes",
    markDone: "Mark complete",
    done: "Complete",
    share: "Share result",
    delete: "Delete",
    noProjects: "No projects yet. Save a blueprint to get started.",
    communityTitle: "Community projects",
    search: "Search projects",
    category: "Category",
    all: "All",
    difficultyFilter: "Difficulty",
    noPosts: "No matching projects yet.",
    toastSaved: "Project saved on this device.",
    toastPdf: "Opening print dialog to save as PDF.",
    demo: "Photos and projects are stored locally in this demo. AI uses Gemini and Upstash from .env.local.",
    aiNotConfigured: "Add GEMINI_API_KEY to .env.local to enable AI.",
    rateLimited: "AI request limit reached. Try again later.",
    serviceNotConfigured:
      "Add the Upstash Redis credentials to .env.local to limit AI requests.",
    aiFailed: "AI could not complete the request. Please try again.",
    validationError: "Check your photos and fields, then try again.",
  },
} as const;

export const exampleIdeas: Idea[] = [
  {
    id: "planter",
    title: { id: "Planter botol gantung", en: "Hanging bottle planter" },
    description: {
      id: "Botol plastik berubah jadi taman vertikal mungil.",
      en: "Turn plastic bottles into a tiny vertical garden.",
    },
    category: "Dekorasi",
    difficulty: "Mudah",
    minutes: 45,
    cost: 15000,
    costAssumptions: "Harga ilustratif dalam rupiah.",
    materials: {
      id: ["Botol plastik", "Tali", "Media tanam"],
      en: ["Plastic bottles", "Rope", "Potting mix"],
    },
    tools: {
      id: ["Gunting", "Spidol", "Penusuk"],
      en: ["Scissors", "Marker", "Awl"],
    },
    steps: {
      id: [
        "Bersihkan dan keringkan botol.",
        "Tandai lalu potong bukaan pada botol.",
        "Lubangi sisi botol dan pasang tali.",
        "Isi media tanam lalu gantung di tempat teduh.",
      ],
      en: [
        "Clean and dry the bottles.",
        "Mark and cut openings in each bottle.",
        "Punch holes in the sides and attach the rope.",
        "Add potting mix and hang in a sheltered spot.",
      ],
    },
    dimensions: "Ukuran disesuaikan dengan botol.",
    safetyNotes: {
      id: ["Gunakan pelindung saat memotong."],
      en: ["Wear protection when cutting."],
    },
    reused: 5,
    co2: 0.4,
    co2Assumptions: "Perkiraan ilustratif, bukan pengukuran langsung.",
  },
  {
    id: "organizer",
    title: { id: "Organizer meja", en: "Desk organizer" },
    description: {
      id: "Kardus sisa menjadi tempat alat tulis yang rapi.",
      en: "Leftover cardboard becomes a tidy desk organizer.",
    },
    category: "Penyimpanan",
    difficulty: "Mudah",
    minutes: 60,
    cost: 20000,
    costAssumptions: "Harga ilustratif dalam rupiah.",
    materials: {
      id: ["Kardus", "Kain perca", "Lem"],
      en: ["Cardboard", "Fabric scraps", "Glue"],
    },
    tools: {
      id: ["Gunting", "Penggaris", "Pensil"],
      en: ["Scissors", "Ruler", "Pencil"],
    },
    steps: {
      id: [
        "Potong kardus sesuai ukuran.",
        "Rangkai bagian dengan lem.",
        "Lapisi dengan kain perca dan biarkan kering.",
      ],
      en: [
        "Cut cardboard to size.",
        "Assemble the parts with glue.",
        "Cover with fabric scraps and let it dry.",
      ],
    },
    dimensions: "Sesuaikan ukuran dengan kebutuhan.",
    safetyNotes: {
      id: ["Gunakan lem sesuai petunjuk kemasan."],
      en: ["Use adhesive according to its label."],
    },
    reused: 3,
    co2: 0.3,
    co2Assumptions: "Perkiraan ilustratif, bukan pengukuran langsung.",
  },
  {
    id: "tote",
    title: { id: "Tas belanja perca", en: "Patchwork tote" },
    description: {
      id: "Potongan kain lama dijahit jadi tas pakai ulang.",
      en: "Old fabric scraps stitched into a reusable tote.",
    },
    category: "Aksesori",
    difficulty: "Sedang",
    minutes: 120,
    cost: 30000,
    costAssumptions: "Harga ilustratif dalam rupiah.",
    materials: {
      id: ["Kain perca", "Benang"],
      en: ["Fabric scraps", "Thread"],
    },
    tools: {
      id: ["Gunting kain", "Jarum", "Kapur jahit"],
      en: ["Fabric scissors", "Needle", "Tailor's chalk"],
    },
    steps: {
      id: [
        "Pilih dan susun potongan kain.",
        "Jahit panel depan dan belakang.",
        "Tambahkan tali bahu dan rapikan jahitan.",
      ],
      en: [
        "Choose and arrange fabric scraps.",
        "Sew the front and back panels.",
        "Attach shoulder straps and finish the seams.",
      ],
    },
    dimensions: "Sesuaikan ukuran dengan kebutuhan.",
    safetyNotes: {
      id: ["Hati-hati saat memakai jarum dan gunting."],
      en: ["Take care when using needles and scissors."],
    },
    reused: 6,
    co2: 0.7,
    co2Assumptions: "Perkiraan ilustratif, bukan pengukuran langsung.",
  },
];
