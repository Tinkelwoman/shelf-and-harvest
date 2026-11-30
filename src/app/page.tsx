import seedData from "@/data/seed-data.json";
import CookbookApp from "@/components/CookbookApp";
import type { Book, Recipe } from "@/lib/types";

export default function HomePage() {
  return (
    <CookbookApp
      initialBooks={seedData.books as Book[]}
      initialRecipes={seedData.recipes as Recipe[]}
    />
  );
}
