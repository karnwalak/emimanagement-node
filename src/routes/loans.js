const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const upload = require('../middleware/upload');
const loanController = require('../controllers/loanController');

const loanCreateValidation = [
  body('loanName').trim().notEmpty().withMessage('Loan name required'),
  body('lenderName').trim().notEmpty().withMessage('Lender name required'),
  body('principalAmount').isFloat({ min: 1 }).withMessage('Principal must be > 0'),
  body('annualInterestRate').isFloat({ min: 0 }).withMessage('Interest rate must be >= 0'),
  body('startDate').isISO8601().withMessage('Valid start date required (ISO 8601)'),
];

router.use(protect);

router.get('/summary', loanController.getSummary);

router
  .route('/')
  .get(loanController.getLoans)
  .post(upload.array('documents', 10), loanCreateValidation, loanController.createLoan);

router
  .route('/:id')
  .get(loanController.getLoan)
  .put(upload.array('documents', 10), loanController.updateLoan)
  .delete(loanController.deleteLoan);

router.patch('/:id/emi/bulk', loanController.bulkUpdateEMIStatus);
router.patch('/:id/emi/:emiNumber', loanController.updateEMIStatus);

router.delete('/:id/documents/:filename', loanController.deleteDocument);

module.exports = router;
