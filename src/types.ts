export type Gender = 'male' | 'female' | 'other';

export interface Person {
  id: string;
  full_name: string;
  nickname: string | null;
  gender: Gender;
  birth_date: string | null;
  death_date: string | null;
  photo_url: string | null;
  biography: string | null;
  is_example: boolean;
  created_at: string;
  updated_at: string;
}

export type PersonInput = Omit<Person, 'id' | 'created_at' | 'updated_at' | 'is_example'>;

export type RelationshipType = 'parent' | 'spouse';

export interface Relationship {
  id: string;
  person_id: string;
  related_person_id: string;
  relationship_type: RelationshipType;
  created_at: string;
}

export interface Comment {
  id: string;
  person_id: string;
  comment_text: string;
  author: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: number;
  site_title: string;
  tree_name: string;
}

export type AddRelationMode = 'parent' | 'child' | 'spouse' | 'sibling' | null;
