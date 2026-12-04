import {
  Anchor, BookOpen, Car, CircleDot, Clapperboard, Cpu, FlaskConical, Gamepad2, Globe, Goal, Hand,
  HelpCircle, Landmark, Leaf, Lightbulb, Music, Pickaxe, Pyramid, Scroll, Swords, Trophy, WandSparkles,
  type LucideIcon, type LucideProps,
} from "lucide-react";

/**
 * Icon names stored in the database are resolved here, so content stays
 * administrable without shipping every Lucide icon to the browser.
 */
const REGISTRY: Record<string, LucideIcon> = {
  Anchor, BookOpen, Car, CircleDot, Clapperboard, Cpu, FlaskConical, Gamepad2, Globe, Goal, Hand,
  Landmark, Leaf, Lightbulb, Music, Pickaxe, Pyramid, Scroll, Swords, Trophy, WandSparkles,
};

export function DynamicIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = REGISTRY[name] ?? HelpCircle;
  return <Icon {...props} />;
}
