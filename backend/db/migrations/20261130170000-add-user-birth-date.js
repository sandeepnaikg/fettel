module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'birthDate', { type: Sequelize.DATEONLY, allowNull: true })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'birthDate')
  },
}
