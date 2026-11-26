import { pageCopy, published } from "../lib/published";
import Home from "../features/home/Home";
import About from "../features/showroom/About";
import Projects from "../features/showroom/Projects";
import Collection from "../features/collection/Collection";
import Delivery from "../features/collection/Delivery";
import Contact from "../features/contact/Contact";

export default async function Storefront({ page, lang }) {
  const copy = await pageCopy(page);
  if (page === "about") return <About lang={lang} copy={copy} />;
  if (page === "projects" || page === "contact") {
    const studies = Object.fromEntries(
      (await published("projects")).map(({ id, ...study }) => [id, study]),
    );
    if (page === "projects") return <Projects lang={lang} copy={copy} studies={studies} />;
    const [channels, products] = await Promise.all([published("settings"), published("products")]);
    return <Contact lang={lang} copy={copy} studies={studies} products={products} channels={channels} />;
  }
  const products = await published("products");
  if (page === "delivery") return <Delivery lang={lang} copy={copy} products={products} />;
  if (page === "products") return <Collection lang={lang} copy={copy} products={products} />;
  const [slides, channels] = await Promise.all([published("slides"), published("settings")]);
  return <Home lang={lang} copy={copy} products={products} slides={slides} channels={channels} />;
}
