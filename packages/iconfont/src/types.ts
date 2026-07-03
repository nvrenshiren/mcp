export interface IconRaw {
  id: number;
  name: string;
  status: number;
  is_private: number;
  category_id: string;
  slug: string;
  unicode: string;
  width: number;
  height: number;
  defs: string | null;
  path_attributes: string | null;
  fills: number;
  font_class: string;
  user_id: number;
  repositorie_id: number;
  created_at: string;
  updated_at: string;
  preview_image: string;
  show_svg: string;
  svg_hash: string;
  svg_fill_hash: string;
  fork_from: string | null;
  deleted_at: string | null;
}

export interface IllustrationRaw {
  id: number;
  target_id: number | null;
  name: string;
  description: string | null;
  type: "illustration" | "illustration_3d";
  svg: string | null;
  png_file: string | null;
  source_file: string | null;
  source_file_name: string | null;
  source_file_type: string | null;
  source_file_size: string | null;
  ext: string;
  width: number | null;
  height: number | null;
  status: number;
  user_id: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  file: string | null;
  preview_url: string | null;
  origin_file: string | null;
  preview_image: string;
  preview_video: string | null;
  meta: Record<string, unknown>;
}

export interface IconSearchResponse {
  code: number;
  data: {
    icons: IconRaw[];
    count: number;
  };
}

export interface IllustrationSearchResponse {
  code: number;
  data: {
    icons: IllustrationRaw[];
    count: number;
  };
}

export interface SearchInput {
  q: string;
  limit?: number;
  sortType?: "updated_at" | "popular";
  fills?: "" | "0" | "1";
  line?: "" | "1";
  fill?: "" | "1";
  flat?: "" | "1";
  hand?: "" | "1";
  simple?: "" | "1";
  complex?: "" | "1";
}

export type StyleFilterValue = "" | "1";

export interface CompactIcon {
  type: "icon";
  id: number;
  name: string;
  font_class: string;
  unicode: string;
  fills: number;
  width: number;
  height: number;
  svg: string;
  preview_image: string;
}

export interface CompactIllustration {
  type: "illustration" | "illustration_3d";
  id: number;
  name: string;
  width: number | null;
  height: number | null;
  /** Inlined SVG source, fetched server-side with a Referer header. null for illustration_3d or if the fetch failed. */
  svg: string | null;
  preview_image: string;
}