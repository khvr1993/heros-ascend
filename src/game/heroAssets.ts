import batmanImg from '../assets/images/hero_batman_figurine_1797085054516.jpg';
import captainImg from '../assets/images/hero_captain_figurine_1797085051887.jpg';
import gokuImg from '../assets/images/hero_goku_figurine_1797085054571.jpg';
import spiderImg from '../assets/images/hero_spider_figurine_1797085053026.jpg';
import thorImg from '../assets/images/hero_thor_figurine_1797085050274.jpg';
import { HeroId } from './types';

export const HERO_AVATARS: Record<HeroId, string> = {
  thor: thorImg,
  captain: captainImg,
  spider: spiderImg,
  batman: batmanImg,
  goku: gokuImg,
};

export function getHeroAvatar(heroId: HeroId): string {
  return HERO_AVATARS[heroId];
}
