import type { Metadata } from "next";
import ProfessionalProfileView from "@/components/itemcardprofissionallistcategoria/professional-profile-view";
import { categoryName } from "@/lib/categories";
import {
  fetchPublicProfessional,
  isPublicImageUrl,
} from "@/lib/public-api";
import { jsonLdString, professionalJsonLd } from "@/lib/structured-data";

type PageProps = {
  params: Promise<{ id: string }>;
};

function excerpt(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const professional = await fetchPublicProfessional(id);

  if (!professional) {
    return {
      title: "Profissional não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const activity =
    professional.title?.trim() ||
    categoryName(professional.category) ||
    "Profissional";
  const description = excerpt(
    professional.description?.trim() ||
      professional.bio?.trim() ||
      `${professional.full_name}, ${activity} na Seke. Veja o perfil, a localização e contacte directamente.`,
    160
  );
  const path = `/categoria-profissional/${encodeURIComponent(professional.id)}`;
  const title = `${professional.full_name} — ${activity}`;
  const photo = isPublicImageUrl(professional.profile_photo_url)
    ? professional.profile_photo_url.trim()
    : null;
  const images = photo
    ? [{ url: photo, alt: `${professional.full_name}, ${activity}` }]
    : [
        {
          url: `/og/profissional/${encodeURIComponent(professional.id)}`,
          width: 1200,
          height: 630,
          alt: `${professional.full_name} — ${activity} na Seke`,
        },
      ];

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "profile",
      locale: "pt_AO",
      url: path,
      siteName: "Seke",
      title: `${title} | Seke`,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Seke`,
      description,
      images: images.map((image) => ({
        url: image.url,
        alt: image.alt,
      })),
    },
  };
}

export default async function ProfessionalProfilePage({ params }: PageProps) {
  const { id } = await params;
  const professional = await fetchPublicProfessional(id);

  return (
    <>
      {professional ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdString(professionalJsonLd(professional)),
          }}
        />
      ) : null}
      <ProfessionalProfileView professionalId={id} />
    </>
  );
}
