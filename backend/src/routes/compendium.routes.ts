import { Router } from 'express';
import { compendium } from '../compendium/repository';
import { FeatCategory } from '../types/compendium';

export function createCompendiumRouter() {
  const router = Router();

  router.get('/summary', (_req, res) => {
    res.json(compendium.getSummary());
  });

  router.get('/bootstrap', (_req, res) => {
    // Full lightweight bootstrap payload for wizard & UI pickers
    res.json({
      skills: compendium.data.skills,
      languages: compendium.data.languages,
      alignments: compendium.data.alignments,
      tools: compendium.data.tools,
      weaponMasteries: compendium.data.weaponMasteries,
      weapons: compendium.data.weapons,
      armors: compendium.data.armors,
      equipmentPacks: compendium.data.equipmentPacks || [],
      eldritchInvocations: compendium.data.eldritchInvocations,
      metamagicOptions: compendium.data.metamagicOptions,
      battleMasterManeuvers: compendium.data.battleMasterManeuvers,
      classes: compendium.data.classes,
      subclasses: compendium.data.subclasses,
      backgrounds: compendium.data.backgrounds,
      species: compendium.data.species,
      feats: compendium.data.feats,
    });
  });

  router.get('/classes', (req, res) => {
    const includeSubclasses = req.query.includeSubclasses === 'true';
    const classes = compendium.data.classes.map(c => ({
      ...c,
      subclasses: includeSubclasses ? compendium.getSubclassesForClass(c.id) : undefined,
    }));
    res.json(classes);
  });

  router.get('/classes/:id', (req, res) => {
    const cls = compendium.getClass(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Clase no encontrada.' });
    res.json({
      ...cls,
      subclasses: compendium.getSubclassesForClass(cls.id),
    });
  });

  router.get('/backgrounds', (_req, res) => {
    res.json(compendium.data.backgrounds);
  });

  router.get('/species', (_req, res) => {
    res.json(compendium.data.species);
  });

  router.get('/feats', (req, res) => {
    const category = req.query.category as FeatCategory | undefined;
    res.json(compendium.getFeatsByCategory(category));
  });

  router.get('/equipment', (_req, res) => {
    res.json({
      weaponMasteries: compendium.data.weaponMasteries,
      weapons: compendium.data.weapons,
      armors: compendium.data.armors,
      equipmentPacks: compendium.data.equipmentPacks || [],
      tools: compendium.data.tools,
      languages: compendium.data.languages,
      trinketsCount: compendium.data.trinkets.length,
    });
  });

  router.get('/spells', (req, res) => {
    const classId = typeof req.query.class === 'string' ? req.query.class : undefined;
    const level = req.query.level !== undefined && req.query.level !== '' ? Number(req.query.level) : undefined;
    const maxLevel = req.query.maxLevel !== undefined && req.query.maxLevel !== '' ? Number(req.query.maxLevel) : undefined;
    const school = typeof req.query.school === 'string' ? req.query.school : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const spells = compendium.searchSpells({ classId, level, maxLevel, school, q });
    res.json(spells);
  });

  router.get('/spells/:id', (req, res) => {
    const sp = compendium.getSpell(req.params.id);
    if (!sp) return res.status(404).json({ error: 'Conjuro no encontrado.' });
    res.json(sp);
  });

  return router;
}
