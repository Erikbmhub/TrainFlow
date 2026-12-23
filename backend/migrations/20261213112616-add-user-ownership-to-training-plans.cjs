"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Incorporamos el propietario obligatorio del plan.
      await queryInterface.addColumn(
        "training_plans",
        "user_id",
        {
          type: Sequelize.UUID,
          allowNull: false,
        },
        { transaction },
      );

      // Relacionamos cada plan con su usuario propietario.
      await queryInterface.addConstraint("training_plans", {
        fields: ["user_id"],
        type: "foreign key",
        name: "training_plans_user_id_fkey",
        references: {
          table: "users",
          field: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
        transaction,
      });

      // Eliminamos la restricción de un plan activo global.
      await queryInterface.removeIndex(
        "training_plans",
        "training_plans_single_active_idx",
        { transaction },
      );

      // Permitimos un único plan activo por usuario.
      await queryInterface.addIndex("training_plans", ["user_id"], {
        name: "training_plans_user_active_idx",
        unique: true,
        where: {
          status: "active",
        },
        transaction,
      });

      // Optimizamos las consultas de planes por propietario.
      await queryInterface.addIndex("training_plans", ["user_id"], {
        name: "training_plans_user_id_idx",
        transaction,
      });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Recuperamos la restricción global original.
      await queryInterface.addIndex("training_plans", ["status"], {
        name: "training_plans_single_active_idx",
        unique: true,
        where: {
          status: "active",
        },
        transaction,
      });

      // Eliminamos los índices relacionados con el propietario.
      await queryInterface.removeIndex(
        "training_plans",
        "training_plans_user_active_idx",
        { transaction },
      );

      await queryInterface.removeIndex(
        "training_plans",
        "training_plans_user_id_idx",
        { transaction },
      );

      // Eliminamos la clave foránea.
      await queryInterface.removeConstraint(
        "training_plans",
        "training_plans_user_id_fkey",
        { transaction },
      );

      // Eliminamos la columna de propiedad.
      await queryInterface.removeColumn("training_plans", "user_id", {
        transaction,
      });
    });
  },
};
