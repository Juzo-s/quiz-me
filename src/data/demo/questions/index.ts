import type { Question } from "@/lib/types";
import { buildQuestions, d } from "./build";
import { BASKETBALL_QUESTIONS } from "./themes/basketball";
import { JJK_QUESTIONS } from "./themes/jujutsu-kaisen";
import { FOOTBALL_QUESTIONS } from "./themes/football";
import { POKEMON_QUESTIONS } from "./themes/pokemon";

/**
 * DEMO QUESTION BANK — written for Quiz Me, French locale. Themes still on the
 * Phase 1 set have 16 questions (4 easy, 6 medium, 4 hard, 2 expert); full themes
 * (~200+ questions) live in `./themes/<slug>.ts`. Facts were checked against the cited
 * source type; each question has exactly one correct answer (always written
 * first here, shuffled server-side).
 */

const E = d("E"), M = d("M"), H = d("H"), X = d("X");

export const DEMO_QUESTIONS: Question[] = [
  ...JJK_QUESTIONS,

  ...buildQuestions("th-onepiece", "Manga One Piece, Eiichiro Oda (Shūeisha, depuis 1997)", [
    [E, "Quel est le rêve de Monkey D. Luffy ?", "Devenir le Roi des Pirates", ["Devenir amiral de la Marine", "Trouver All Blue", "Devenir le meilleur sabreur"]],
    [E, "Au début de la série, quel pouvoir le fruit du démon de Luffy lui donne-t-il ?", "Un corps élastique comme du caoutchouc", ["Le contrôle du feu", "La capacité de découper son corps", "L'invisibilité"]],
    [E, "Quel membre de l'équipage combat avec trois sabres ?", "Roronoa Zoro", ["Sanji", "Usopp", "Brook"]],
    [E, "Quel est le rôle de Sanji à bord ?", "Cuisinier", ["Navigateur", "Médecin", "Charpentier"]],
    [M, "Quel membre de l'équipage est un renne médecin ?", "Tony Tony Chopper", ["Franky", "Jinbe", "Brook"]],
    [M, "Comment s'appelle le premier navire de l'équipage de Luffy ?", "Le Vogue Merry", ["Le Thousand Sunny", "Le Red Force", "Le Moby Dick"]],
    [M, "Qui a confié son chapeau de paille à Luffy ?", "Shanks", ["Gol D. Roger", "Monkey D. Garp", "Portgas D. Ace"]],
    [M, "Quelle navigatrice de l'équipage rêve de dessiner une carte du monde ?", "Nami", ["Nico Robin", "Nefertari Vivi", "Boa Hancock"]],
    [M, "Comment s'appelle l'ancien Roi des Pirates ?", "Gol D. Roger", ["Edward Newgate", "Monkey D. Dragon", "Silvers Rayleigh"]],
    [M, "Quel membre de l'équipage est archéologue ?", "Nico Robin", ["Nami", "Usopp", "Franky"]],
    [H, "Quel fruit du démon Portgas D. Ace avait-il mangé ?", "Le Mera Mera no Mi", ["Le Hie Hie no Mi", "Le Magu Magu no Mi", "Le Goro Goro no Mi"]],
    [H, "Dans quelle mer Luffy a-t-il grandi ?", "East Blue", ["North Blue", "West Blue", "South Blue"]],
    [H, "Comment s'appelle le deuxième navire de l'équipage, construit par Franky ?", "Le Thousand Sunny", ["L'Oro Jackson", "Le Red Force", "Le Polar Tang"]],
    [H, "Quelle prison sous-marine Luffy infiltre-t-il pour tenter de sauver Ace ?", "Impel Down", ["Enies Lobby", "Marineford", "Punk Hazard"]],
    [X, "En quelle année le premier chapitre de One Piece a-t-il été publié ?", "1997", ["1995", "1999", "2001"]],
    [X, "Comment s'appelle le grand sabre noir de Dracule Mihawk ?", "Yoru", ["Shusui", "Wado Ichimonji", "Enma"]],
  ]),

  ...buildQuestions("th-naruto", "Manga Naruto, Masashi Kishimoto (Shūeisha, 1999-2014)", [
    [E, "Quel démon est scellé dans le corps de Naruto ?", "Kyûbi, le renard à neuf queues", ["Shukaku, le tanuki à une queue", "Hachibi, le bœuf-pieuvre", "Gobi, le cheval-dauphin"]],
    [E, "Dans quel village vit Naruto ?", "Konoha, le village caché de la Feuille", ["Suna, le village caché du Sable", "Kiri, le village caché de la Brume", "Kumo, le village caché des Nuages"]],
    [E, "Quel titre Naruto rêve-t-il d'obtenir ?", "Hokage", ["Kazekage", "Mizukage", "Raikage"]],
    [E, "Qui est le professeur de l'équipe 7 ?", "Kakashi Hatake", ["Iruka Umino", "Jiraiya", "Asuma Sarutobi"]],
    [M, "À quel clan Sasuke appartient-il ?", "Uchiha", ["Hyûga", "Senju", "Uzumaki"]],
    [M, "Quelle technique Jiraiya enseigne-t-il à Naruto ?", "Le Rasengan", ["Le Chidori", "L'Amaterasu", "Le Kamui"]],
    [M, "Quel pouvoir oculaire héréditaire possèdent les membres du clan Hyûga ?", "Le Byakugan", ["Le Sharingan", "Le Rinnegan", "Le Tenseigan"]],
    [M, "Quel Hokage a scellé le démon renard dans Naruto à sa naissance ?", "Minato Namikaze, le Quatrième", ["Hiruzen Sarutobi, le Troisième", "Hashirama Senju, le Premier", "Tobirama Senju, le Deuxième"]],
    [M, "Quel ninja du village du Sable est l'hôte de Shukaku ?", "Gaara", ["Kankurô", "Temari", "Baki"]],
    [M, "Qui enseigne le ninjutsu médical à Sakura ?", "Tsunade", ["Shizune", "Kurenai Yûhi", "Anko Mitarashi"]],
    [H, "Combien de queues possède Shukaku ?", "Une", ["Deux", "Trois", "Cinq"]],
    [H, "Quelle organisation traque les hôtes des démons à queues ?", "L'Akatsuki", ["La Racine", "L'Anbu", "Les Sept Épéistes"]],
    [H, "Qui est le frère aîné de Sasuke ?", "Itachi Uchiha", ["Obito Uchiha", "Shisui Uchiha", "Madara Uchiha"]],
    [H, "Qui fut le premier Hokage de Konoha ?", "Hashirama Senju", ["Tobirama Senju", "Hiruzen Sarutobi", "Madara Uchiha"]],
    [X, "En quelle année la publication du manga Naruto s'est-elle terminée ?", "2014", ["2010", "2012", "2016"]],
    [X, "Quel est le nom du grand crapaud chef que Jiraiya et Naruto invoquent ?", "Gamabunta", ["Manda", "Katsuyu", "Enma"]],
  ]),

  ...POKEMON_QUESTIONS,

  ...buildQuestions("th-minecraft", "Minecraft (Mojang Studios) et wiki officiel", [
    [E, "Quelle créature verte s'approche en silence avant d'exploser ?", "Le Creeper", ["Le Zombie", "L'Enderman", "Le Squelette"]],
    [E, "Avec quoi fabrique-t-on un établi ?", "Des planches de bois", ["Des blocs de pierre", "Des lingots de fer", "Du sable"]],
    [E, "Avant l'arrivée du Netherite, quel matériau donnait les meilleurs outils ?", "Le diamant", ["Le fer", "L'or", "L'émeraude"]],
    [E, "Quel mode de jeu donne des ressources illimitées et permet de voler ?", "Le mode Créatif", ["Le mode Survie", "Le mode Aventure", "Le mode Hardcore"]],
    [M, "Quel bloc sert à construire le cadre d'un portail du Nether ?", "L'obsidienne", ["La pierre taillée", "La netherrack", "Le bloc de quartz"]],
    [M, "Quel boss attend le joueur dans l'End ?", "L'Ender Dragon", ["Le Wither", "Le Gardien", "Le Warden"]],
    [M, "Quel studio a créé Minecraft ?", "Mojang", ["Blizzard", "Valve", "Ubisoft"]],
    [M, "Quel bloc permet de faire fondre du minerai de fer ?", "Le fourneau", ["L'établi", "L'enclume", "L'alambic"]],
    [M, "En quelle année Microsoft a-t-il racheté Mojang ?", "2014", ["2011", "2016", "2019"]],
    [M, "Qui a créé Minecraft à l'origine ?", "Markus « Notch » Persson", ["Jens Bergensten", "Gabe Newell", "Hideo Kojima"]],
    [H, "Quel objet aide à localiser une forteresse de l'End ?", "L'œil de l'Ender", ["La boussole", "La perle de l'Ender", "La carte vierge"]],
    [H, "Quel objet combine-t-on avec un outil en diamant pour obtenir un outil en Netherite ?", "Un lingot de Netherite", ["Un débris antique", "Un bloc d'obsidienne", "Une étoile du Nether"]],
    [H, "Quel ingrédient est indispensable pour fabriquer un alambic ?", "Un bâton de Blaze", ["Une verrue du Nether", "De la poudre à canon", "Une larme de Ghast"]],
    [H, "Quelle créature neutre se téléporte et devient hostile si on la regarde dans les yeux ?", "L'Enderman", ["Le Piglin", "Le Shulker", "Le Blaze"]],
    [X, "En quelle année la version 1.0 de Minecraft est-elle sortie ?", "2011", ["2009", "2010", "2012"]],
    [X, "Combien d'obsidiennes faut-il au minimum pour un portail du Nether sans les coins ?", "10", ["8", "12", "14"]],
  ]),

  ...buildQuestions("th-lol", "League of Legends (Riot Games) et archives de la scène e-sport", [
    [E, "Quel studio développe League of Legends ?", "Riot Games", ["Blizzard Entertainment", "Valve", "Epic Games"]],
    [E, "Combien de joueurs compte chaque équipe en partie classique ?", "5", ["3", "4", "6"]],
    [E, "Comment s'appelle la carte principale du jeu ?", "La Faille de l'invocateur", ["L'Abîme hurlant", "La Forêt torturée", "La Cité de Bandle"]],
    [E, "Quelle structure faut-il détruire pour remporter la partie ?", "Le Nexus", ["L'inhibiteur", "La fontaine", "Le trône"]],
    [M, "Quel monstre épique renforce les sbires de l'équipe qui le vainc ?", "Le Baron Nashor", ["Le dragon des nuages", "Le Carapateur", "Le Gromp"]],
    [M, "En quelle année League of Legends est-il sorti ?", "2009", ["2007", "2011", "2013"]],
    [M, "Quelle équipe a remporté le premier championnat du monde, en 2011 ?", "Fnatic", ["SK Telecom T1", "Taipei Assassins", "Samsung White"]],
    [M, "Combien de tourelles protègent chaque voie d'une équipe, hors tourelles du Nexus ?", "3", ["2", "4", "5"]],
    [M, "Quel sort d'invocateur permet un court bond instantané ?", "Saut éclair", ["Téléportation", "Embrasement", "Fantôme"]],
    [M, "Comment s'appelle le monde dans lequel se déroule l'univers du jeu ?", "Runeterra", ["Azeroth", "Tamriel", "Valoran-Prime"]],
    [H, "À quel poste joue le joueur sud-coréen Faker ?", "Mid", ["Top", "Jungle", "Support"]],
    [H, "Quelle série animée Netflix sortie en 2021 se déroule dans l'univers du jeu ?", "Arcane", ["Castlevania", "Cyberpunk: Edgerunners", "Dota: Dragon's Blood"]],
    [H, "Dans Arcane, quelle ville est surnommée la cité du progrès ?", "Piltover", ["Zaun", "Demacia", "Noxus"]],
    [H, "Dans Arcane, qui est la sœur de Jinx ?", "Vi", ["Caitlyn", "Mel", "Sevika"]],
    [X, "League of Legends s'inspire d'une carte personnalisée de quel jeu ?", "Warcraft III", ["StarCraft", "Age of Empires II", "Command & Conquer"], "La carte Defense of the Ancients (DotA) a posé les bases du genre MOBA."],
    [X, "Dans quelle ville s'est jouée la finale des Worlds 2019 ?", "Paris", ["Berlin", "Séoul", "Los Angeles"]],
  ]),

  ...FOOTBALL_QUESTIONS,
  ...BASKETBALL_QUESTIONS,

  ...buildQuestions("th-egypte", "Encyclopædia Universalis et musée du Louvre, département des Antiquités égyptiennes", [
    [E, "Quel fleuve traverse l'Égypte du sud au nord ?", "Le Nil", ["L'Euphrate", "Le Tigre", "Le Jourdain"]],
    [E, "Comment appelle-t-on les souverains de l'Égypte antique ?", "Les pharaons", ["Les sultans", "Les califes", "Les satrapes"]],
    [E, "Quelle est la plus grande des pyramides de Gizeh ?", "La pyramide de Khéops", ["La pyramide de Khéphren", "La pyramide de Mykérinos", "La pyramide de Djéser"]],
    [E, "Comment appelle-t-on l'écriture sacrée des Égyptiens ?", "Les hiéroglyphes", ["Le cunéiforme", "Les runes", "L'alphabet phénicien"]],
    [M, "Quel pharaon a été rendu célèbre par la découverte de son tombeau presque intact en 1922 ?", "Toutânkhamon", ["Ramsès II", "Khéops", "Akhenaton"]],
    [M, "Quel archéologue a découvert le tombeau de Toutânkhamon ?", "Howard Carter", ["Auguste Mariette", "Flinders Petrie", "Jean-François Champollion"]],
    [M, "Quel objet a permis de déchiffrer les hiéroglyphes ?", "La pierre de Rosette", ["Le papyrus d'Ani", "La palette de Narmer", "Le disque de Phaistos"]],
    [M, "Qui a annoncé le déchiffrement des hiéroglyphes en 1822 ?", "Jean-François Champollion", ["Thomas Young", "Howard Carter", "Auguste Mariette"]],
    [M, "Quel dieu à tête de chacal est associé à la momification ?", "Anubis", ["Horus", "Thot", "Sobek"]],
    [M, "Quel dieu personnifie le soleil dans la religion égyptienne ?", "Râ", ["Osiris", "Seth", "Ptah"]],
    [H, "Quelle reine a régné comme pharaon au XVe siècle av. J.-C. ?", "Hatchepsout", ["Néfertiti", "Néfertari", "Cléopâtre VII"]],
    [H, "Quel pharaon a imposé le culte du dieu Aton ?", "Akhenaton", ["Ramsès II", "Thoutmôsis III", "Séthi Ier"]],
    [H, "Qui fut la dernière souveraine de la dynastie ptolémaïque ?", "Cléopâtre VII", ["Bérénice IV", "Arsinoé II", "Hatchepsout"]],
    [H, "Quelle ville égyptienne a été fondée par Alexandre le Grand ?", "Alexandrie", ["Memphis", "Thèbes", "Louxor"]],
    [X, "Pour quel pharaon la pyramide à degrés de Saqqarah a-t-elle été construite ?", "Djéser", ["Snéfrou", "Khéops", "Ounas"], "Son architecte, Imhotep, est l'un des rares bâtisseurs égyptiens dont le nom est connu."],
    [X, "Quelle bataille a opposé Ramsès II aux Hittites vers 1274 av. J.-C. ?", "La bataille de Qadesh", ["La bataille de Megiddo", "La bataille d'Actium", "La bataille de Péluse"]],
  ]),

  ...buildQuestions("th-geo", "Atlas National Geographic et CIA World Factbook", [
    [E, "Quel est le plus grand océan du monde ?", "L'océan Pacifique", ["L'océan Atlantique", "L'océan Indien", "L'océan Arctique"]],
    [E, "Quelle est la capitale du Japon ?", "Tokyo", ["Kyoto", "Osaka", "Séoul"]],
    [E, "Sur quel continent se trouve le Maroc ?", "L'Afrique", ["L'Europe", "L'Asie", "L'Océanie"]],
    [E, "Quelle est la capitale de l'Italie ?", "Rome", ["Milan", "Naples", "Florence"]],
    [M, "Quelle est la capitale de l'Australie ?", "Canberra", ["Sydney", "Melbourne", "Perth"]],
    [M, "Quel est le plus haut sommet du monde ?", "L'Everest", ["Le K2", "Le Kilimandjaro", "L'Aconcagua"]],
    [M, "Quel est le plus grand pays du monde par sa superficie ?", "La Russie", ["Le Canada", "La Chine", "Les États-Unis"]],
    [M, "Quelle est la capitale du Canada ?", "Ottawa", ["Toronto", "Montréal", "Vancouver"]],
    [M, "Quel est le plus grand désert chaud du monde ?", "Le Sahara", ["Le désert d'Arabie", "Le désert de Gobi", "Le Kalahari"]],
    [M, "Quel détroit sépare l'Espagne du Maroc ?", "Le détroit de Gibraltar", ["Le détroit du Bosphore", "Le détroit de Messine", "Le Pas de Calais"]],
    [H, "Quelle est la capitale du Kazakhstan ?", "Astana", ["Almaty", "Tachkent", "Bichkek"]],
    [H, "Quel est le plus long fleuve d'Europe ?", "La Volga", ["Le Danube", "Le Rhin", "Le Dniepr"]],
    [H, "Quel est le plus petit État du monde par sa superficie ?", "Le Vatican", ["Monaco", "Saint-Marin", "Le Liechtenstein"]],
    [H, "Quelle est la capitale de la Nouvelle-Zélande ?", "Wellington", ["Auckland", "Christchurch", "Hamilton"]],
    [X, "Quel est le lac le plus profond du monde ?", "Le lac Baïkal", ["Le lac Tanganyika", "La mer Caspienne", "Le lac Supérieur"]],
    [X, "En comptant ses territoires d'outre-mer, quel pays utilise le plus de fuseaux horaires ?", "La France", ["La Russie", "Les États-Unis", "Le Royaume-Uni"], "La France et ses territoires couvrent 12 fuseaux horaires."],
  ]),

  ...buildQuestions("th-culture", "Encyclopædia Britannica et Larousse", [
    [E, "Combien de jours compte une année bissextile ?", "366", ["365", "364", "367"]],
    [E, "Qui a peint La Joconde ?", "Léonard de Vinci", ["Michel-Ange", "Raphaël", "Botticelli"]],
    [E, "Combien de côtés possède un hexagone ?", "6", ["5", "7", "8"]],
    [E, "Quelle est la monnaie du Japon ?", "Le yen", ["Le won", "Le yuan", "Le baht"]],
    [M, "Quel est le symbole chimique de l'or ?", "Au", ["Or", "Ag", "Go"]],
    [M, "Quelle planète est la plus proche du Soleil ?", "Mercure", ["Vénus", "Mars", "La Terre"]],
    [M, "Qui a écrit Les Misérables ?", "Victor Hugo", ["Émile Zola", "Gustave Flaubert", "Alexandre Dumas"]],
    [M, "Quelle est la plus grande planète du système solaire ?", "Jupiter", ["Saturne", "Neptune", "Uranus"]],
    [M, "Combien d'os compte le squelette d'un adulte ?", "206", ["186", "212", "226"]],
    [M, "En quelle année l'être humain a-t-il marché sur la Lune pour la première fois ?", "1969", ["1965", "1971", "1975"]],
    [H, "Quel gaz est le plus abondant dans l'atmosphère terrestre ?", "Le diazote", ["Le dioxygène", "Le dioxyde de carbone", "L'argon"]],
    [H, "Quel compositeur a écrit Les Quatre Saisons ?", "Antonio Vivaldi", ["Jean-Sébastien Bach", "Wolfgang Amadeus Mozart", "Joseph Haydn"]],
    [H, "Quelle est la vitesse approximative de la lumière dans le vide ?", "300 000 km/s", ["30 000 km/s", "150 000 km/s", "3 000 000 km/s"]],
    [H, "Qui a écrit le roman 1984 ?", "George Orwell", ["Aldous Huxley", "Ray Bradbury", "H. G. Wells"]],
    [X, "Quel est l'élément chimique le plus abondant dans l'univers ?", "L'hydrogène", ["L'hélium", "L'oxygène", "Le carbone"]],
    [X, "Combien de touches compte un piano standard moderne ?", "88", ["76", "84", "92"]],
  ]),

  ...buildQuestions("th-mytho", "Hésiode (Théogonie), Homère, et Dictionnaire de la mythologie grecque et romaine (P. Grimal)", [
    [E, "Qui est le roi des dieux de l'Olympe ?", "Zeus", ["Apollon", "Arès", "Héphaïstos"]],
    [E, "Quel dieu règne sur les mers ?", "Poséidon", ["Hadès", "Hermès", "Dionysos"]],
    [E, "Quel héros a accompli les douze travaux ?", "Héraclès", ["Achille", "Thésée", "Jason"]],
    [E, "Quelle déesse est associée à la sagesse ?", "Athéna", ["Aphrodite", "Héra", "Artémis"]],
    [M, "Quel dieu règne sur les Enfers ?", "Hadès", ["Arès", "Cronos", "Hermès"]],
    [M, "Quelle Gorgone avait des serpents à la place des cheveux et pétrifiait d'un regard ?", "Méduse", ["Scylla", "Échidna", "Circé"]],
    [M, "Quel héros a tranché la tête de Méduse ?", "Persée", ["Thésée", "Ulysse", "Bellérophon"]],
    [M, "Quel dieu sert de messager aux Olympiens ?", "Hermès", ["Apollon", "Éole", "Hypnos"]],
    [M, "Sur quelle montagne siègent les principaux dieux grecs ?", "Le mont Olympe", ["Le mont Parnasse", "Le mont Ida", "Le mont Athos"]],
    [M, "Quel héros est le personnage principal de l'Odyssée ?", "Ulysse", ["Achille", "Énée", "Agamemnon"]],
    [H, "Quel Titan a volé le feu aux dieux pour l'offrir aux humains ?", "Prométhée", ["Atlas", "Cronos", "Hypérion"]],
    [H, "Quel artisan a conçu le labyrinthe de Crète ?", "Dédale", ["Icare", "Héphaïstos", "Minos"]],
    [H, "Quelle créature Thésée tue-t-il au cœur du labyrinthe ?", "Le Minotaure", ["La Chimère", "L'Hydre de Lerne", "Le Sphinx"]],
    [H, "Quel Titan est le père de Zeus ?", "Cronos", ["Ouranos", "Océan", "Japet"]],
    [X, "Quel fleuve des Enfers fait oublier leur vie passée aux âmes qui en boivent ?", "Le Léthé", ["Le Styx", "L'Achéron", "Le Phlégéthon"]],
    [X, "Quelle Titanide est la mère des neuf Muses ?", "Mnémosyne", ["Théia", "Rhéa", "Thémis"]],
  ]),

  ...buildQuestions("th-hp", "Romans Harry Potter, J.K. Rowling (traduction française Gallimard)", [
    [E, "Dans quelle maison de Poudlard Harry est-il réparti ?", "Gryffondor", ["Serpentard", "Poufsouffle", "Serdaigle"]],
    [E, "Comment s'appelle la chouette de Harry ?", "Hedwige", ["Coquecigrue", "Errol", "Hermès"]],
    [E, "Quel sport se joue sur des balais ?", "Le Quidditch", ["Le Bavboules", "Le Quodpot", "Les Échecs version sorcier"]],
    [E, "Qui dirige Poudlard au début de la saga ?", "Albus Dumbledore", ["Minerva McGonagall", "Severus Rogue", "Cornelius Fudge"]],
    [M, "De quelle voie part le Poudlard Express à King's Cross ?", "La voie 9 ¾", ["La voie 7 ½", "La voie 10 ¼", "La voie 12"]],
    [M, "Quel sortilège sert à désarmer un adversaire ?", "Expelliarmus", ["Stupéfix", "Wingardium Leviosa", "Lumos"]],
    [M, "Qui enseigne les potions à Harry lors de sa première année ?", "Severus Rogue", ["Horace Slughorn", "Remus Lupin", "Filius Flitwick"]],
    [M, "Quel animal représente la maison Serpentard ?", "Le serpent", ["L'aigle", "Le blaireau", "Le lion"]],
    [M, "Quel objet permet à Hermione de remonter le temps dans le troisième tome ?", "Un Retourneur de Temps", ["Une Pensine", "Un Portoloin", "Un Miroir du Riséd"]],
    [M, "Comment s'appelle la banque des sorciers ?", "Gringotts", ["Barjow et Beurk", "Fleury et Bott", "Ollivander"]],
    [H, "Quelle forme prend le Patronus de Harry ?", "Un cerf", ["Un loup", "Une loutre", "Un phénix"]],
    [H, "Quel est le vrai nom de Voldemort dans la traduction française ?", "Tom Elvis Jedusor", ["Tom Marvolo Riddle", "Tom Salazar Gaunt", "Tom Albus Jedusor"]],
    [H, "Quel est le cœur de la baguette de Harry ?", "Une plume de phénix", ["Un crin de licorne", "Un ventricule de dragon", "Un cheveu de Vélane"]],
    [H, "Quel elfe de maison servait la famille Malefoy ?", "Dobby", ["Kreattur", "Winky", "Hokey"]],
    [X, "En quel bois est faite la baguette de Harry ?", "En houx", ["En if", "En sureau", "En saule"]],
    [X, "Quel était le nom de jeune fille de la mère de Harry ?", "Lily Evans", ["Lily Dursley", "Lily Prewett", "Lily Black"]],
  ]),
];
