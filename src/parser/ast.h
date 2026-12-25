#pragma once

#include "lexer/token.h"

#include <vector>

namespace parser {

enum class NodeKind {
    Program,
    TypeAlias,
    Type,
    ArrayType,
    Variable,
    Function,
    FunctionHead,
    Parameter,
    Block,
    If,
    While,
    For,
    Return,
    Read,
    Print,
    Break,
    Continue,
    EmptyStatement,
    ExpressionStatement,
    Missing,
    Identifier,
    Literal,
    ArrayLiteral,
    Group,
    Call,
    Index,
    Cast,
    Unary,
    Binary,
    Assignment
};

struct Node {
    NodeKind kind;
    lexer::Token token;
    std::vector<Node> children;
};

} // namespace parser
