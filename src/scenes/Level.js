import { LEVEL, LEVEL_SIZE, SCALE } from "../core/constants.js";
import { Door } from '../entities/Door.js';
import { Key } from '../entities/Key.js';
import { Npc } from '../entities/Npc.js';
import { Potion } from '../entities/Potion.js';
import { Spike } from '../entities/Spike.js';
import { Stairs } from '../entities/Stairs.js';
import { Student } from '../entities/Student.js';

import { EVENTS } from '../core/events.js';

export class Level extends Phaser.Scene
{
    constructor()
    {
        super({key:'level'});
    }

    preload()
    { //Carga assets en memoria
        this.cameras.main.setBackgroundColor('#000');

        const levelIndex = Phaser.Math.Clamp(LEVEL.LEVEL_ACTUAL, 1, LEVEL.MAX_LEVELS);
        LEVEL.LEVEL_ACTUAL = levelIndex;
        this.levelKey = `level${levelIndex}`;

        this.load.setPath('assets/tiled/maps');
        this.load.tilemapTiledJSON(this.levelKey, `${this.levelKey}.json`);

        this.load.setPath('assets/tiled/tilesets');
        this.load.image('ts-monochrome_tilemap_transparent','ts-monochrome_tilemap_transparent.png');
    }

    create()
    { //Pinta assets en pantalla
        let levelKey = this.levelKey || `level${LEVEL.LEVEL_ACTUAL}`;
        if (!this.cache.tilemap.exists(levelKey))
        {
            levelKey = 'level1';
            LEVEL.LEVEL_ACTUAL = 1;
        }

        const map = this.make.tilemap({ key: levelKey });
        const tileset = map.addTilesetImage(
            'ts-monochrome_tilemap_transparent',
            'ts-monochrome_tilemap_transparent'
        );

        const bgLayer = map.createLayer('layer_bg_details', tileset, 0, 0);
        const wallsLayer = map.createLayer('layer_walls', tileset, 0, 0);
        const platformsLayer = map.createLayer('layer_platforms', tileset, 0, 0);
        const fgLayer = map.createLayer('layer_fg_details', tileset, 0, 0);
        const uiLayer = map.createLayer('layer_ui', tileset, 0, 0);
        const referenceLayer = map.createLayer('reference_objects', tileset, 0, 0);
        const collisions = map.createLayer('layer_collisions', tileset, 0, 0);

        const layerHasTiles = (layer) =>
        {
            if (!layer || !layer.layer || !layer.layer.data) return false;
            return layer.layer.data.some((row) => row.some((tile) => tile.index !== -1));
        };

        const hasVisualTiles = [bgLayer, wallsLayer, platformsLayer, fgLayer].some(layerHasTiles);
        if (collisions)
        {
            collisions.setCollisionByExclusion([-1], true);
            collisions.setVisible(!hasVisualTiles);
        }
        if (referenceLayer) referenceLayer.setVisible(false);

        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

        const entitiesLayer = map.getObjectLayer('level_entities');
        if (entitiesLayer && entitiesLayer.objects)
        {
            entitiesLayer.objects.forEach((obj) =>
            {
                switch (obj.type)
                {
                    case 'Student':
                        this.student = new Student(this, obj.x, obj.y, 'student', obj);
                        break;
                    case 'Npc':
                        new Npc(this, obj.x, obj.y, 'npc', obj);
                        break;
                    case 'Door':
                        new Door(this, obj.x, obj.y, 'door', obj);
                        break;
                    case 'Key':
                        new Key(this, obj.x, obj.y, 'key', obj);
                        break;
                    case 'Potion':
                        new Potion(this, obj.x, obj.y, 'potion', obj);
                        break;
                    case 'Spike':
                        new Spike(this, obj.x, obj.y, 'spike', obj);
                        break;
                    case 'Stairs':
                        new Stairs(this, obj.x, obj.y, 'stairs', obj);
                        break;
                }
            });
        }

        if (this.student)
        {
            this.game.events.emit(EVENTS.STUDENT_READY, this.student);
        }

        if (this.student)
        {
            if (collisions && layerHasTiles(collisions))
            {
                this.physics.add.collider(this.student, collisions);
            }
            else
            {
                if (wallsLayer)
                {
                    wallsLayer.setCollisionByExclusion([-1], true);
                    this.physics.add.collider(this.student, wallsLayer);
                }
                if (platformsLayer)
                {
                    platformsLayer.setCollisionByExclusion([-1], true);
                    this.physics.add.collider(this.student, platformsLayer);
                }
            }
        }

        this.keys = this.input.keyboard.addKeys({
            zoom: Phaser.Input.Keyboard.KeyCodes.Z,
            restart: Phaser.Input.Keyboard.KeyCodes.R,
            prev: Phaser.Input.Keyboard.KeyCodes.B,
            next: Phaser.Input.Keyboard.KeyCodes.N
        });

        this.zoomSfx = this.sound.add('snd_zoom', Phaser.Sound.BaseSound);
        this.baseZoom = this.cameras.main.zoom;
        this.zoomed = false;

        if (this.student)
        {
            this.cameras.main.startFollow(this.student, true, 0.1, 0.1);
        }

        if (!this.ambientLevel || !this.ambientLevel.isPlaying)
        {
            this.ambientLevel = this.sound.add('snd_ambientLevel', { loop: true, volume: 0.5 });
            this.ambientLevel.play();
        }

        this.events.on('shutdown', () =>
        {
            if (this.ambientLevel && this.ambientLevel.isPlaying)
            {
                this.ambientLevel.stop();
            }
        });

        if (this.scene.isActive('hud'))
        {
            this.scene.stop('hud');
        }
        this.scene.launch('hud');
        this.scene.bringToTop('hud');
    }

    update()
    {
        if (Phaser.Input.Keyboard.JustDown(this.keys.zoom))
        {
            this.zoomed = !this.zoomed;
            this.cameras.main.setZoom(this.zoomed ? this.baseZoom * 2 : this.baseZoom);
            this.zoomSfx.play();
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.restart))
        {
            this.scene.restart();
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.prev))
        {
            if (LEVEL.LEVEL_ACTUAL > 1)
            {
                LEVEL.LEVEL_ACTUAL -= 1;
                this.scene.restart();
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.keys.next))
        {
            if (LEVEL.LEVEL_ACTUAL < LEVEL.MAX_LEVELS)
            {
                LEVEL.LEVEL_ACTUAL += 1;
                this.scene.restart();
            }
            else
            {
                this.scene.start('credits');
            }
        }
    }
}
