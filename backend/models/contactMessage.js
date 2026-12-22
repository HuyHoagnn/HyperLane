'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class ContactMessage extends Model {}

    ContactMessage.init({
        name: { type: DataTypes.STRING, allowNull: false },
        email: { type: DataTypes.STRING, allowNull: false },
        phone: { type: DataTypes.STRING, allowNull: true },
        message: { type: DataTypes.TEXT, allowNull: false },
        status: {
            type: DataTypes.ENUM('new', 'read', 'replied'),
            allowNull: false,
            defaultValue: 'new'
        }
    }, {
        sequelize,
        modelName: 'ContactMessage',
        tableName: 'contact_messages',
        timestamps: true
    });

    return ContactMessage;
};
