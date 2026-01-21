import { EVENTS } from '../core/events.js';

export class Door extends Phaser.Physics.Arcade.Sprite
{
    /**
    * @param {Phaser.Scene} _scene
    * @param {number} _posX
    * @param {number} _posY
    * @param {string} _texture
    * @param {any} _tiledObj - objeto de Tiled (para propiedades)
    */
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

        // Props de Tiled
        const props = {};
        for (const p of (_tiledObj?.properties || [])) props[p.name] = p.value;
        this.isExit = !!props.exit;
        this.isOpened = !!props.opened;

        // Tipos de puerta (4 frames en spritesheet)
        // 0: cerrada normal, 1: cerrada con llave, 2: abierta, 3: variante (si la hubiera)
        if (this.isOpened) this.setFrame(2);
        else this.setFrame(this.isExit ? 1 : 0);

        if (this.isExit && this.isOpened)
        {
            this.setTint(0x22ff66);
        }

        // Zona de puerta (para eventos)
        this.zone = this.scene.add.zone(this.x, this.y, 22, 26)
        .setOrigin(0.5, 1);
        this.scene.physics.add.existing(this.zone);
        this.zone.body.setAllowGravity(false);
        this.zone.body.setImmovable(true);
        this.zone.body.setCircle(11);
        this.zone.body.debugBodyColor = 0xffffff;

        this.student = null;
        this._studentInside = false;

        // Escuchar eventos globales
        this.scene.game.events.on(EVENTS.STUDENT_READY, this.onStudentReady, this);
        this.scene.game.events.on(EVENTS.STUDENT_PICKUP_KEY, this.onStudentPickedUpKey, this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    onStudentPickedUpKey()
    {
        // Si es puerta de salida cerrada, se abre al coger la llave
        if (this.isExit && !this.isOpened)
        {
            this.isOpened = true;
            this.setFrame(2);
            this.setTint(0x22ff66);
            this.scene.game.events.emit(EVENTS.DOOR_OPENED ?? 'door:opened');
            if (this._collider)
            {
                this.scene.physics.world.removeCollider(this._collider);
                this._collider = null;
            }
        }
    }

    onStudentReady(_student)
    {
        if (!this.scene || !this.scene.physics) return;
        this.student = _student;
        this._studentInside = false;
        // Colisión física con el cuerpo de la puerta (si está cerrada)
        this._collider = this.scene.physics.add.collider(_student, this, () => {}, null, this);

        // Si está abierta, no debe colisionar
        if (this.isOpened && this._collider)
        {
            this.scene.physics.world.removeCollider(this._collider);
            this._collider = null;
        }
    }

    preUpdate(time, delta)
    {
        super.preUpdate(time, delta);
        if (!this.student || !this.zone) return;

        this.zone.setPosition(this.x, this.y);
        const inZone = Phaser.Geom.Intersects.RectangleToRectangle(
            this.student.getBounds(),
            this.zone.getBounds()
        );

        if (inZone && !this._studentInside)
        {
            this._studentInside = true;
            if (this.isExit)
            {
                if (this.isOpened)
                {
                    this.scene.game.events.emit(EVENTS.STUDENT_IN_OPENED_DOOR_ZONE, {
                        doorX: this.x,
                        doorY: this.y,
                        door: this
                    });
                }
                else
                {
                    this.scene.game.events.emit(EVENTS.STUDENT_FIND_KEY);
                }
            }
        }
        else if (!inZone && this._studentInside)
        {
            this._studentInside = false;
        }
    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_READY, this.onStudentReady, this);
        this.scene.game.events.off(EVENTS.STUDENT_PICKUP_KEY, this.onStudentPickedUpKey, this);
    }
}
