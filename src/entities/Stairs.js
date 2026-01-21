import { EVENTS } from '../core/events.js';

export class Stairs extends Phaser.Physics.Arcade.Sprite
{
    constructor(_scene, _posX, _posY, _texture, _tiledObj = null)
    {
        super(_scene, _posX, _posY, _texture);

        this.scene = _scene;
        this.tiled = _tiledObj;

        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.body.debugShowBody = false;
        this.body.debugShowVelocity = false;

        // Tipo de pieza
        const props = {};
        for (const p of (_tiledObj?.properties || []))
        {
            if (!p || !p.name) continue;
            props[String(p.name).toLowerCase()] = p.value;
        }
        this.piece = props.piece || props.part || props.type || (_tiledObj?.name || 'segment');
        const frameOverride = Number.isFinite(Number(props.frame)) ? Number(props.frame) : null;
        this.setPieceType(this.piece, frameOverride);

        // Zona de escalera (para poder entrar/salir en cualquier punto)
        this.zone = this.scene.add.zone(this.x, this.y, 14, 16)
        .setOrigin(0.5, 1);
        this.scene.physics.add.existing(this.zone);
        this.zone.body.setAllowGravity(false);
        this.zone.body.setImmovable(true);
        this.zone.body.debugShowBody = false;
        this.zone.body.debugShowVelocity = false;
        this.zone.body.debugBodyColor = 0xffffff;

        // Cap de escalera: al tocar, finaliza escalada (evento de “salir”)
        if (this.piece === 'cap')
        {
            this.capZone = this.scene.add.zone(this.x, this.y - 8, 14, 10)
            .setOrigin(0.5, 1);
            this.scene.physics.add.existing(this.capZone);
            this.capZone.body.setAllowGravity(false);
            this.capZone.body.setImmovable(true);
            this.capZone.body.debugShowBody = false;
            this.capZone.body.debugShowVelocity = false;
            this.capZone.body.debugBodyColor = 0xffaa00;
        }

        this.scene.game.events.on(EVENTS.STUDENT_READY, this.onStudentReady, this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    onStudentReady(_student)
    {
        if (!this.scene || !this.scene.physics) return;
        // Emitimos un evento custom simple a través de un string para no tocar core/events.js
        // (Student escucha 'stairs:in' y 'stairs:cap')
        this.scene.physics.add.overlap(_student, this.zone, () =>
        {
            this.scene.game.events.emit('stairs:in');
        }, null, this);

        if (this.capZone)
        {
            this.scene.physics.add.overlap(_student, this.capZone, () =>
            {
                this.scene.game.events.emit('stairs:cap');
            }, null, this);
        }
    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_READY, this.onStudentReady, this);
    }

    setPieceType(_pieceType, _frameOverride = null)
    {
        // spr_stairs tiene 4 frames verticales
        // Mapeo simple: base->0, segment->1, cap->2, alt->3
        if (Number.isInteger(_frameOverride))
        {
            this.setFrame(_frameOverride);
            return;
        }
        const piece = String(_pieceType || '').toLowerCase();
        switch(piece)
        {
            case 'cap':
            case 'top':
                this.setFrame(2);
                break;
            case 'base':
            case 'bottom':
                this.setFrame(0);
                break;
            case 'segment':
            case 'middle':
            case 'mid':
            case 'center':
                this.setFrame(1);
                break;
            case 'full':
            case 'single':
                this.setFrame(3);
                break;
            default:
                this.setFrame(1);
                break;
        }
    }
}
