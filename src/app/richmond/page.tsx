import type { Metadata } from "next";
import MunicipalityPage, {
  generateMetadata as generateMunicipalityMetadata,
} from "../city/[municipality]/page";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return generateMunicipalityMetadata({
    params: Promise.resolve({ municipality: "richmond" }),
  });
}

export default async function RichmondPage() {
  return <MunicipalityPage params={Promise.resolve({ municipality: "richmond" })} />;
}
