import ts from 'typescript-eslint'
export default [...ts.configs.recommended,{ignores:['**/.next/**','**/dist/**','**/next-env.d.ts','**/*.js']},{rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}]}}]
