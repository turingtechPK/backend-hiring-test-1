import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

class Call extends Model {
    public id!: string;
    public sid!: string;
    public from!: string;
    public to!: string;
    public status!: string;
    public direction!: string;
    public duration!: number;
    public recordingUrl!: string | null;
    public actionTaken!: string | null;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

Call.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        sid: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        from: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        to: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        status: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'initiated',
        },
        direction: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'inbound',
        },
        duration: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        recordingUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        actionTaken: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'calls',
    }
);

export default Call;
