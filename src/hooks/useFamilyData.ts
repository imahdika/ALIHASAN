import { useCallback, useEffect, useState } from 'react';
import { supabase, PHOTOS_BUCKET } from '../lib/supabase';
import type { Comment, Person, PersonInput, Relationship, RelationshipType, Settings } from '../types';
import { validateParentChild, validateSpouse } from '../utils/validation';

export function useFamilyData() {
  const [people, setPeople] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [peopleRes, relRes, commentRes, settingsRes] = await Promise.all([
        supabase.from('people').select('*').order('created_at', { ascending: true }),
        supabase.from('relationships').select('*'),
        supabase.from('comments').select('*').order('created_at', { ascending: true }),
        supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      ]);
      if (peopleRes.error) throw peopleRes.error;
      if (relRes.error) throw relRes.error;
      if (commentRes.error) throw commentRes.error;
      setPeople(peopleRes.data || []);
      setRelationships(relRes.data || []);
      setComments(commentRes.data || []);
      setSettings(settingsRes.data || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load family tree data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // ---------- People ----------

  const addPerson = useCallback(async (input: Partial<PersonInput> & { full_name: string }) => {
    const { data, error: err } = await supabase
      .from('people')
      .insert({ ...input })
      .select()
      .single();
    if (err) throw new Error(err.message);
    setPeople((prev) => [...prev, data]);
    return data as Person;
  }, []);

  const updatePerson = useCallback(async (id: string, input: Partial<PersonInput>) => {
    const { data, error: err } = await supabase
      .from('people')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (err) throw new Error(err.message);
    setPeople((prev) => prev.map((p) => (p.id === id ? data : p)));
    return data as Person;
  }, []);

  const deletePerson = useCallback(async (id: string) => {
    const { error: err } = await supabase.from('people').delete().eq('id', id);
    if (err) throw new Error(err.message);
    setPeople((prev) => prev.filter((p) => p.id !== id));
    setRelationships((prev) => prev.filter((r) => r.person_id !== id && r.related_person_id !== id));
    setComments((prev) => prev.filter((c) => c.person_id !== id));
  }, []);

  const uploadPhoto = useCallback(async (personId: string, file: File) => {
    const ext = file.name.split('.').pop();
    const path = `${personId}/${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage.from(PHOTOS_BUCKET).upload(path, file, { upsert: true });
    if (uploadErr) throw new Error(uploadErr.message);
    const { data } = supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }, []);

  // ---------- Relationships ----------

  const addRelationship = useCallback(
    async (personId: string, relatedPersonId: string, type: RelationshipType) => {
      if (type === 'parent') {
        const check = validateParentChild(personId, relatedPersonId, relationships);
        if (!check.ok) throw new Error(check.error);
      } else {
        const check = validateSpouse(personId, relatedPersonId, relationships);
        if (!check.ok) throw new Error(check.error);
      }
      const { data, error: err } = await supabase
        .from('relationships')
        .insert({ person_id: personId, related_person_id: relatedPersonId, relationship_type: type })
        .select()
        .single();
      if (err) throw new Error(err.message);
      setRelationships((prev) => [...prev, data]);
      return data as Relationship;
    },
    [relationships]
  );

  const deleteRelationship = useCallback(async (id: string) => {
    const { error: err } = await supabase.from('relationships').delete().eq('id', id);
    if (err) throw new Error(err.message);
    setRelationships((prev) => prev.filter((r) => r.id !== id));
  }, []);

  /** Convenience: create a full person + attach them via the given relation to an anchor person. */
  const addPersonWithRelation = useCallback(
    async (
      input: Partial<PersonInput> & { full_name: string },
      anchorPersonId: string,
      relation: 'parent' | 'child' | 'spouse' | 'sibling'
    ) => {
      const newPerson = await addPerson(input);
      try {
        if (relation === 'child') {
          await addRelationship(anchorPersonId, newPerson.id, 'parent');
        } else if (relation === 'parent') {
          await addRelationship(newPerson.id, anchorPersonId, 'parent');
        } else if (relation === 'spouse') {
          await addRelationship(anchorPersonId, newPerson.id, 'spouse');
        } else if (relation === 'sibling') {
          const anchorParents = relationships.filter(
            (r) => r.relationship_type === 'parent' && r.related_person_id === anchorPersonId
          );
          for (const rel of anchorParents) {
            await addRelationship(rel.person_id, newPerson.id, 'parent');
          }
        }
      } catch (e) {
        // Roll back the created person if the relationship failed validation.
        await deletePerson(newPerson.id);
        throw e;
      }
      return newPerson;
    },
    [addPerson, addRelationship, deletePerson, relationships]
  );

  // ---------- Comments ----------

  const addComment = useCallback(
    async (personId: string, text: string, author: string, isPublic: boolean) => {
      const { data, error: err } = await supabase
        .from('comments')
        .insert({ person_id: personId, comment_text: text, author, is_public: isPublic })
        .select()
        .single();
      if (err) throw new Error(err.message);
      setComments((prev) => [...prev, data]);
      return data as Comment;
    },
    []
  );

  const updateComment = useCallback(async (id: string, text: string, isPublic: boolean) => {
    const { data, error: err } = await supabase
      .from('comments')
      .update({ comment_text: text, is_public: isPublic, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (err) throw new Error(err.message);
    setComments((prev) => prev.map((c) => (c.id === id ? data : c)));
  }, []);

  const deleteComment = useCallback(async (id: string) => {
    const { error: err } = await supabase.from('comments').delete().eq('id', id);
    if (err) throw new Error(err.message);
    setComments((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // ---------- Settings ----------

  const updateSettings = useCallback(async (input: Partial<Omit<Settings, 'id'>>) => {
    const { data, error: err } = await supabase
      .from('settings')
      .upsert({ id: 1, ...settings, ...input })
      .select()
      .single();
    if (err) throw new Error(err.message);
    setSettings(data);
  }, [settings]);

  // ---------- Bulk ----------

  const deleteExampleData = useCallback(async () => {
    const exampleIds = people.filter((p) => p.is_example).map((p) => p.id);
    for (const id of exampleIds) {
      await deletePerson(id);
    }
  }, [people, deletePerson]);

  /**
   * Restores a previously exported backup. Original UUIDs are preserved on insert so that
   * relationships and comments (which reference person IDs) relink correctly. Best used to
   * restore into an empty database; importing into a populated tree may collide on IDs.
   */
  const importBundle = useCallback(
    async (bundlePeople: Person[], bundleRelationships: Relationship[], bundleComments: Comment[]) => {
      if (bundlePeople.length) {
        const { error: err } = await supabase.from('people').insert(bundlePeople);
        if (err) throw new Error(`Import failed while inserting people: ${err.message}`);
      }
      if (bundleRelationships.length) {
        const { error: err } = await supabase.from('relationships').insert(bundleRelationships);
        if (err) throw new Error(`Import failed while inserting relationships: ${err.message}`);
      }
      if (bundleComments.length) {
        const { error: err } = await supabase.from('comments').insert(bundleComments);
        if (err) throw new Error(`Import failed while inserting comments: ${err.message}`);
      }
      await refetch();
    },
    [refetch]
  );

  return {
    people,
    relationships,
    comments,
    settings,
    loading,
    error,
    refetch,
    addPerson,
    updatePerson,
    deletePerson,
    uploadPhoto,
    addRelationship,
    deleteRelationship,
    addPersonWithRelation,
    addComment,
    updateComment,
    deleteComment,
    updateSettings,
    deleteExampleData,
    importBundle,
  };
}

export type FamilyData = ReturnType<typeof useFamilyData>;
