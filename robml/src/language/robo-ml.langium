grammar RoboMl

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT returns number: /[0-9]+/;

BOOL returns boolean:
    "true" | "false";
Unit returns string:
    'mm' | 'cm';
terminal ComparisonOperator returns string:
    '<' | '<=' | '==' | '>=' | '>' | '!=';
VarType returns string:
    'number' | 'bool';
FunctionType returns string:
    VarType | 'void';
Direction returns string:
    'Forward' | 'Backward' | 'Left' | 'Right';
RotationDirection returns string:
    'Clock' | 'CounterClock';
SensorCall returns string:
    'getDistance()' | 'getTimestamp()'
;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;

entry RoboProgram:
    entrypoint=Entrypoint defs+=FunctionDef*
;

Entrypoint:
    'let' 'void' 'entry' '()' body=Block
;

FunctionDef:
    'let' returnType=FunctionType name=ID ('()' | ('(' parameters+=Parameter ("," parameters+=Parameter)* ')' )) body=Block
;

Parameter:
    type=VarType name=ID;

Block:
    '{' statements+=Statement* '}';

Statement:
    (SetSpeedStmt | IfStmt | LoopStmt | VariableAffStmt | VariableDeclStmt | MovementStmt | RotationStmt | FunctionCallStmt | ReturnStmt)
;

ReturnStmt:
    'return' (expr=Expression)?;

Expression:
    OrExpr;

OrExpr infers Expression:
    AndExpr   ({infer BinaryExpression.left=current} operator='or'  right=AndExpr)*;

AndExpr infers Expression:
    CompareExpr ({infer BinaryExpression.left=current} operator='and' right=CompareExpr)*;

CompareExpr infers Expression:
    AddExpr ({infer BinaryExpression.left=current} operator=ComparisonOperator right=AddExpr)?;

AddExpr infers Expression:
    MulExpr   ({infer BinaryExpression.left=current} operator=('+'|'-') right=MulExpr)*;

MulExpr infers Expression:
    UnaryExpr ({infer BinaryExpression.left=current} operator=('*'|'/') right=UnaryExpr)*;

UnaryExpr infers Expression:
    Not | Primary;

Not:
    'not' expr=UnaryExpr;

Primary infers Expression:
    NumberPrimary | BoolLiteral | '(' Expression ')';

NumberPrimary infers Expression:
    (NumberLiteral | SensorCall | FunctionCall | VariableRef ) ('in' unit=Unit)?;

NumberLiteral:
    val=INT;

BoolLiteral:
    val=BOOL;

FunctionCall:
    ref=[FunctionDef:ID] ( '()' | '(' parameters+=Expression  ("," parameters+=Expression  )* ')')
;

VariableRef:
    decl=[VariableDeclStmt:ID]
;

IfStmt:
    'if' condition=OrExpr 'then' thenBlock=Block ( 'else' elseBlock=Block)?
;

LoopStmt:
    'loop' condition=OrExpr block=Block;

VariableDeclStmt:
    'var' type=VarType name=ID '=' value=Expression;

VariableAffStmt:
    decl=[VariableDeclStmt:ID] '=' expr=Expression;

MovementStmt:
    direction=Direction expr=Expression;

RotationStmt:
    rotation=RotationDirection degrees=Expression;

SetSpeedStmt:
    'setSpeed(' value=Expression ')';

FunctionCallStmt:
    voidfct=[FunctionDef:ID] '(' ( parameters+=Expression  ("," parameters+=Expression  )*)? ')';
