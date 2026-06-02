import multer from 'multer';

/**
 * Multer instance configured to store uploaded files in the uploads/ directory.
 * Imported separately to avoid circular dependencies between server.js and ingest.js.
 */
const upload = multer({ dest: 'uploads/' });

export default upload;
