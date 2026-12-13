cmake_minimum_required(VERSION 3.16)
project(ProgrammingLanguage LANGUAGES CXX)

add_executable(lexer
    main.cpp
    src/lexer/lexer.cpp
    src/lexer/token.cpp
    src/lexer/trie.cpp
)
target_include_directories(lexer PRIVATE src)
target_compile_features(lexer PRIVATE cxx_std_17)
