import type { Category, QuizTheme } from "@/lib/types";

/**
 * DEMO DATA — categories and themes used until the database (Phase 2) exists.
 * The UI never imports this file directly: it goes through `@/lib/data`.
 */

export const DEMO_CATEGORIES: Category[] = [
  { id: "cat-anime", slug: "anime-manga", name: "Anime & Manga", description: "Séries, mangas et studios d'animation japonais.", icon: "BookOpen", sortOrder: 1, isActive: true },
  { id: "cat-gaming", slug: "gaming", name: "Gaming", description: "Jeux vidéo, studios et e-sport.", icon: "Gamepad2", sortOrder: 2, isActive: true },
  { id: "cat-cinema", slug: "cinema-series", name: "Cinéma & Séries", description: "Films, sagas et séries.", icon: "Clapperboard", sortOrder: 3, isActive: true },
  { id: "cat-sport", slug: "sport", name: "Sport", description: "Compétitions, records et légendes.", icon: "Trophy", sortOrder: 4, isActive: true },
  { id: "cat-histoire", slug: "histoire", name: "Histoire", description: "Civilisations, empires et grandes dates.", icon: "Scroll", sortOrder: 5, isActive: true },
  { id: "cat-geo", slug: "geographie", name: "Géographie", description: "Pays, capitales et reliefs.", icon: "Globe", sortOrder: 6, isActive: true },
  { id: "cat-sciences", slug: "sciences", name: "Sciences", description: "Physique, chimie, biologie et espace.", icon: "FlaskConical", sortOrder: 7, isActive: true },
  { id: "cat-mytho", slug: "mythologie", name: "Mythologie", description: "Dieux, héros et légendes.", icon: "Landmark", sortOrder: 8, isActive: true },
  { id: "cat-musique", slug: "musique", name: "Musique", description: "Artistes, genres et instruments.", icon: "Music", sortOrder: 9, isActive: true },
  { id: "cat-culture", slug: "culture-generale", name: "Culture générale", description: "Un peu de tout, pour tout le monde.", icon: "Lightbulb", sortOrder: 10, isActive: true },
  { id: "cat-tech", slug: "technologie", name: "Technologie", description: "Informatique, inventions et internet.", icon: "Cpu", sortOrder: 11, isActive: true },
];

const modes = { solo: true, duel: true, survival: true };

export const DEMO_THEMES: QuizTheme[] = [
  {
    id: "th-jjk", slug: "jujutsu-kaisen", categoryId: "cat-anime", name: "Jujutsu Kaisen",
    shortDescription: "Exorcistes, fléaux et techniques occultes.",
    description: "Teste tes connaissances sur l'univers du manga de Gege Akutami : personnages, techniques, clans et grands arcs.",
    visual: { hue: 262, icon: "Hand", pattern: "rings", imageUrl: "/covers/jujutsu-kaisen.webp", imagePosition: "50% 80%" }, status: "published", isFeatured: true, popularity: 98, createdAt: "2026-11-28", modes,
  },
  {
    id: "th-onepiece", slug: "one-piece", categoryId: "cat-anime", name: "One Piece",
    shortDescription: "Pirates, fruits du démon et Grand Line.",
    description: "Équipages, fruits du démon et îles légendaires de la saga d'Eiichiro Oda.",
    visual: { hue: 12, icon: "Anchor", pattern: "waves", imageUrl: "/covers/one-piece.webp", imagePosition: "50% 22%" }, status: "published", isFeatured: true, popularity: 96, createdAt: "2026-10-02", modes,
  },
  {
    id: "th-naruto", slug: "naruto", categoryId: "cat-anime", name: "Naruto",
    shortDescription: "Ninjas, villages cachés et jutsus.",
    description: "Villages, clans et techniques ninjas du manga de Masashi Kishimoto.",
    visual: { hue: 28, icon: "Leaf", pattern: "diagonal", imageUrl: "/covers/naruto.webp", imagePosition: "70% 65%" }, status: "published", isFeatured: false, popularity: 91, createdAt: "2026-09-15", modes,
  },
  {
    id: "th-bleach", slug: "bleach", categoryId: "cat-anime", name: "Bleach",
    shortDescription: "Shinigami, Hollow et zanpakutô.",
    description: "Le Gotei 13, les Arrancar et les Quincy du manga de Tite Kubo.",
    visual: { hue: 20, icon: "Swords", pattern: "diagonal", imageUrl: "/covers/bleach.webp", imagePosition: "30% 50%" }, status: "published", isFeatured: false, popularity: 84, createdAt: "2026-12-04", modes,
  },
  {
    id: "th-dragon-ball", slug: "dragon-ball", categoryId: "cat-anime", name: "Dragon Ball",
    shortDescription: "Saiyans, Dragon Balls et transformations.",
    description: "De Dragon Ball à Super : combats, personnages et coulisses de l'œuvre d'Akira Toriyama.",
    visual: { hue: 32, icon: "Swords", pattern: "dots", imageUrl: "/covers/dragon-ball.webp", imagePosition: "45% 30%" }, status: "published", isFeatured: false, popularity: 90, createdAt: "2026-12-04", modes,
  },
  {
    id: "th-pokemon", slug: "pokemon", categoryId: "cat-gaming", name: "Pokémon",
    shortDescription: "Types, évolutions et régions.",
    description: "Types, évolutions, régions et histoire de la licence depuis 1996.",
    visual: { hue: 48, icon: "CircleDot", pattern: "dots", imageUrl: "/covers/pokemon.webp", imagePosition: "50% 50%" }, status: "published", isFeatured: true, popularity: 94, createdAt: "2026-09-20", modes,
  },
  {
    id: "th-minecraft", slug: "minecraft", categoryId: "cat-gaming", name: "Minecraft",
    shortDescription: "Blocs, craft et dimensions.",
    description: "Recettes, créatures, dimensions et histoire du jeu de construction le plus vendu.",
    visual: { hue: 132, icon: "Pickaxe", pattern: "grid" }, status: "published", isFeatured: false, popularity: 88, createdAt: "2026-11-20", modes,
  },
  {
    id: "th-lol", slug: "league-of-legends", categoryId: "cat-gaming", name: "League of Legends",
    shortDescription: "Champions, carte et Arcane.",
    description: "La Faille de l'invocateur, les champions de Runeterra et la série Arcane.",
    visual: { hue: 205, icon: "Swords", pattern: "hex", imageUrl: "/covers/league-of-legends.webp", imagePosition: "50% 40%" }, status: "published", isFeatured: false, popularity: 86, createdAt: "2026-11-30", modes,
  },
  {
    id: "th-valorant", slug: "valorant", categoryId: "cat-gaming", name: "Valorant",
    shortDescription: "Agents, cartes et armes.",
    description: "Agents, capacités, cartes, armes et lore du FPS tactique de Riot Games.",
    visual: { hue: 352, icon: "Swords", pattern: "diagonal", imageUrl: "/covers/valorant.webp", imagePosition: "40% 30%" }, status: "published", isFeatured: false, popularity: 85, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-voiture", slug: "voiture", categoryId: "cat-tech", name: "Voiture",
    shortDescription: "Marques, mécanique et sport auto.",
    description: "Constructeurs, modèles mythiques, mécanique, sport automobile et Code de la route.",
    visual: { hue: 220, icon: "Car", pattern: "diagonal", imageUrl: "/covers/voiture.webp", imagePosition: "70% 55%" }, status: "published", isFeatured: false, popularity: 80, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-cinema", slug: "cinematographie", categoryId: "cat-cinema", name: "Cinématographie",
    shortDescription: "Films, réalisateurs et Oscars.",
    description: "Grands films, réalisateurs, acteurs, récompenses et technique du cinéma, d'hier à aujourd'hui.",
    visual: { hue: 225, icon: "Clapperboard", pattern: "grid", imageUrl: "/covers/cinematographie.webp", imagePosition: "30% 50%" }, status: "published", isFeatured: false, popularity: 83, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-rap-fr", slug: "rap-fr", categoryId: "cat-musique", name: "RAP FR",
    shortDescription: "Artistes, albums et histoire du rap français.",
    description: "Des pionniers d'IAM et NTM à la nouvelle génération : groupes, albums, vrais noms et villes du rap français.",
    visual: { hue: 260, icon: "Music", pattern: "dots", imageUrl: "/covers/rap-fr.webp", imagePosition: "50% 60%" }, status: "published", isFeatured: false, popularity: 87, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-musique", slug: "musique", categoryId: "cat-musique", name: "Musique",
    shortDescription: "Instruments, classique, pop et chanson.",
    description: "Solfège, instruments, compositeurs classiques, pop, rock, jazz et chanson française.",
    visual: { hue: 290, icon: "Music", pattern: "waves", imageUrl: "/covers/musique.webp", imagePosition: "50% 40%" }, status: "published", isFeatured: false, popularity: 82, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-histoire", slug: "histoire", categoryId: "cat-histoire", name: "Histoire",
    shortDescription: "Grandes dates, empires et révolutions.",
    description: "De l'Antiquité au XXIe siècle : batailles, souverains, révolutions et grandes dates de l'histoire de France et du monde.",
    visual: { hue: 12, icon: "Scroll", pattern: "rings", imageUrl: "/covers/histoire.webp", imagePosition: "50% 35%" }, status: "published", isFeatured: false, popularity: 84, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-anatomie", slug: "anatomie", categoryId: "cat-sciences", name: "Anatomie",
    shortDescription: "Os, muscles et organes.",
    description: "Le corps humain : squelette, muscles, organes, systèmes et grands noms de l'anatomie.",
    visual: { hue: 8, icon: "FlaskConical", pattern: "waves", imageUrl: "/covers/anatomie.webp", imagePosition: "20% 40%" }, status: "published", isFeatured: false, popularity: 78, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-sport", slug: "sport", categoryId: "cat-sport", name: "Sport",
    shortDescription: "Athlétisme, tennis, rugby, cyclisme, JO et grands records.",
    description: "Toutes disciplines hors football et basket : Jeux olympiques, tennis, rugby, cyclisme, natation, athlétisme et sports d'hiver.",
    visual: { hue: 140, icon: "Trophy", pattern: "rings", imageUrl: "/covers/sport.webp", imagePosition: "50% 50%" }, status: "published", isFeatured: false, popularity: 80, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-esport-lol", slug: "esport-lol", categoryId: "cat-gaming", name: "Esport LoL",
    shortDescription: "Worlds, MSI, LCK, LEC : équipes et joueurs pros de League of Legends.",
    description: "La scène compétitive de League of Legends : palmarès des Worlds et du MSI, grandes équipes, joueurs légendaires et vocabulaire de la compétition.",
    visual: { hue: 45, icon: "Trophy", pattern: "hex", imageUrl: "/covers/esport-lol.webp", imagePosition: "50% 40%" }, status: "published", isFeatured: false, popularity: 82, createdAt: "2026-12-05", modes,
  },
  {
    id: "th-football", slug: "football", categoryId: "cat-sport", name: "Football",
    shortDescription: "Coupes du monde, clubs et records.",
    description: "Coupes du monde, grands clubs, records et légendes du ballon rond.",
    visual: { hue: 150, icon: "Goal", pattern: "grid", imageUrl: "/covers/football.webp", imagePosition: "50% 30%" }, status: "published", isFeatured: true, popularity: 93, createdAt: "2026-08-30", modes,
  },
  {
    id: "th-basketball", slug: "basketball", categoryId: "cat-sport", name: "Basketball",
    shortDescription: "NBA, Jeux olympiques et légendes.",
    description: "Règles, finales NBA, records, légendes et parcours de l'équipe de France.",
    visual: { hue: 22, icon: "Trophy", pattern: "rings", imageUrl: "/covers/basketball.webp", imagePosition: "50% 35%" }, status: "published", isFeatured: false, popularity: 85, createdAt: "2026-12-04", modes,
  },
  {
    id: "th-egypte", slug: "egypte-antique", categoryId: "cat-histoire", name: "Égypte antique",
    shortDescription: "Pharaons, dieux et pyramides.",
    description: "Trois mille ans de civilisation au bord du Nil : pharaons, dieux, monuments et découvertes.",
    visual: { hue: 38, icon: "Pyramid", pattern: "diagonal" }, status: "published", isFeatured: false, popularity: 74, createdAt: "2026-07-12", modes,
  },
  {
    id: "th-geo", slug: "geographie", categoryId: "cat-geo", name: "Géographie",
    shortDescription: "Capitales, fleuves et sommets.",
    description: "Capitales, fleuves, montagnes et records naturels autour du globe.",
    visual: { hue: 190, icon: "Globe", pattern: "rings" }, status: "published", isFeatured: false, popularity: 80, createdAt: "2026-06-05", modes,
  },
  {
    id: "th-culture", slug: "culture-generale", categoryId: "cat-culture", name: "Culture générale",
    shortDescription: "Un peu de tout, pour tout le monde.",
    description: "Sciences, arts, histoire et curiosités : le thème idéal pour s'échauffer.",
    visual: { hue: 235, icon: "Lightbulb", pattern: "dots" }, status: "published", isFeatured: true, popularity: 90, createdAt: "2026-06-01", modes,
  },
  {
    id: "th-mytho", slug: "mythologie-grecque", categoryId: "cat-mytho", name: "Mythologie grecque",
    shortDescription: "Olympiens, titans et héros.",
    description: "Les dieux de l'Olympe, les Titans, les héros et les créatures des mythes grecs.",
    visual: { hue: 222, icon: "Landmark", pattern: "waves" }, status: "published", isFeatured: false, popularity: 77, createdAt: "2026-11-10", modes,
  },
  {
    id: "th-hp", slug: "harry-potter", categoryId: "cat-cinema", name: "Harry Potter",
    shortDescription: "Sorciers, maisons et sortilèges.",
    description: "Poudlard, ses maisons, ses sortilèges et les personnages de la saga de J.K. Rowling.",
    visual: { hue: 345, icon: "WandSparkles", pattern: "hex" }, status: "published", isFeatured: false, popularity: 89, createdAt: "2026-10-25", modes,
  },
];
